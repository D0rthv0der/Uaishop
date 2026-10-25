"use server";

import { prisma } from "@/lib/prisma";
import { encrypt, getSession, readSessionCookie, revokeOtherSessions, setSessionCookie } from "@/lib/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomInt } from "crypto";
import { hashPassword, passwordMatches } from "@/lib/passwordPepper";
import {
  capitalizeName,
  displayPersonName,
  joinPersonName,
  passwordError,
} from "@/lib/validations";
import { splitDocumento } from "@/lib/documento";
import { ADMIN_HOME } from "@/lib/adminGate";
import { clearResetFlow, getResetFlow, hashResetCode, setResetFlow } from "@/lib/passwordReset";
import {
  LOGIN_WINDOW_MS,
  clientIpFromHeaders,
  loginLock,
  loginLockMessage,
  normalizeLoginEmail,
} from "@/lib/loginThrottle";
import { saveUploadBuffer } from "@/lib/storage";
import { hitLimit } from "@/lib/requestGuard";
import { recordSecurityEvent } from "@/lib/securityEvent";
import { plainLine } from "@/lib/textGuard";

export async function registerAction(formData: FormData) {
  const ip = clientIpFromHeaders(await headers());
  if (process.env.NODE_ENV !== "test") {
    const cadastroLimit = await hitLimit(`cadastro:${ip}`, 5, 60 * 60 * 1000);
    if (cadastroLimit.limited) {
      return { error: loginLockMessage(cadastroLimit.retryAfterSec) };
    }
  }

  const firstName = capitalizeName(plainLine(String(formData.get("nome") || ""), 60));
  const lastName = capitalizeName(plainLine(String(formData.get("sobrenome") || ""), 60));
  const nome = joinPersonName(firstName, lastName);
  if (!nome) {
    return { error: "Informe o nome e o sobrenome." };
  }
  const email = formData.get("email") as string;
  const { isValidEmail, isValidPhone, phoneDigits } = await import(
    "@/lib/validations"
  );
  const telefone = phoneDigits(String(formData.get("telefone") || ""));
  const documento = splitDocumento(formData.get("cpf_cnpj") as string | null);
  if (documento.error) {
    return { error: documento.error };
  }
  const senha = formData.get("senha") as string;
  const confirmacao = formData.get("confirmacao") as string;
  
  if (!isValidEmail(email) || email.length > 120) {
    return { error: "Formato de e-mail inválido." };
  }

  if (!isValidPhone(telefone)) {
    return { error: "Telefone inválido. Digite o DDD e o número (10 ou 11 dígitos)." };
  }

  if (senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  const senhaInvalida = passwordError(senha);
  if (senhaInvalida) {
    return { error: senhaInvalida };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return {
      error: "Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere a senha.",
    };
  }

  const senha_hash = await hashPassword(senha);
  
  let foto_perfil = null;
  const fotoPerfilFile = formData.get("foto_perfil") as File | null;
  if (fotoPerfilFile && fotoPerfilFile.size > 0) {
    const buffer = Buffer.from(await fotoPerfilFile.arrayBuffer());
    const fileName = `${Date.now()}-${fotoPerfilFile.name.replace(/[^a-zA-Z0-9.-]/g, "") || "foto.jpg"}`;
    foto_perfil = await saveUploadBuffer(buffer, fileName, "users");
  }

  const user = await prisma.user.create({
    data: {
      nome: firstName,
      sobrenome: lastName,
      email,
      telefone,
      cpf: documento.cpf,
      cnpj: documento.cnpj,
      senha_hash,
      foto_perfil,
    },
  });

  const sessionData = {
    userId: user.id,
    email: user.email,
    nome: displayPersonName(user),
    sv: user.session_version,
  };
  const sessionToken = await encrypt(sessionData);
  await setSessionCookie(sessionToken);
  await recordSecurityEvent({ tipo: "cadastro", ip, email: user.email });
  redirect("/");
}

export async function loginAction(formData: FormData) {
  const email = normalizeLoginEmail(String(formData.get("email") || ""));
  const senha = formData.get("senha") as string;
  const ip = clientIpFromHeaders(await headers());
  const windowStart = new Date(Date.now() - LOGIN_WINDOW_MS);

  const [emailFailures, ipFailures] = await Promise.all([
    prisma.loginAttempt.findMany({
      where: { email, sucesso: false, created_at: { gt: windowStart } },
      select: { created_at: true },
    }),
    prisma.loginAttempt.findMany({
      where: { ip, sucesso: false, created_at: { gt: windowStart } },
      select: { created_at: true },
    }),
  ]);

  const lock = loginLock({ emailFailures, ipFailures });
  if (lock.locked) {
    await recordSecurityEvent({
      tipo: "bloqueio_login",
      ip,
      email,
      detalhe: "limite de tentativas",
    });
    return {
      error: loginLockMessage(lock.retryAfterSec),
      retryAfter: lock.retryAfterSec,
    };
  }

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
  });
  if (!user) {
    await recordFailedLogin(email, ip);
    await recordSecurityEvent({ tipo: "falha_login", ip, email });
    return { error: "E-mail ou senha incorretos." };
  }

  const senhaConfere = await passwordMatches(senha, user.senha_hash);
  if (!senhaConfere) {
    await recordFailedLogin(email, ip);
    await recordSecurityEvent({ tipo: "falha_login", ip, email });
    return { error: "E-mail ou senha incorretos." };
  }

  if (!user.is_active) {
    return { error: "Sua conta está desativada." };
  }

  if (senhaConfere === "legado") {
    await prisma.user.update({
      where: { id: user.id },
      data: { senha_hash: await hashPassword(senha) },
    });
  }

  await prisma.loginAttempt.deleteMany({ where: { email, sucesso: false } });

  const sessionData = {
    userId: user.id,
    email: user.email,
    nome: displayPersonName(user),
    isAdmin: user.is_admin,
    sv: user.session_version,
  };
  const sessionToken = await encrypt(sessionData);
  await setSessionCookie(sessionToken);
  await recordSecurityEvent({ tipo: "login", ip, email: user.email });
  redirect(user.is_admin ? ADMIN_HOME : "/");
}

async function recordFailedLogin(email: string, ip: string) {
  const staleBefore = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await prisma.$transaction([
    prisma.loginAttempt.create({
      data: { email, ip, sucesso: false },
    }),
    prisma.loginAttempt.deleteMany({
      where: { created_at: { lt: staleBefore } },
    }),
  ]);
}

export async function logoutAction() {
  const raw = await readSessionCookie();
  if (raw?.userId) {
    try {
      await revokeOtherSessions(raw.userId);
    } catch {
      // A saída deste navegador continua mesmo se o banco não atualizar.
    }
  }
  const cookieStore = await cookies();
  cookieStore.delete("session");
  redirect("/auth/login");
}

export async function requestPasswordChangeFromProfile() {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { email: true },
  });
  if (!user) {
    return { error: "Usuário não encontrado." };
  }

  const formData = new FormData();
  formData.set("email", user.email);
  formData.set("origem", "perfil");
  return requestPasswordReset(formData);
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email || email.length > 120) {
    return { error: "Informe o e-mail cadastrado." };
  }
  const ip = clientIpFromHeaders(await headers());
  if (process.env.NODE_ENV !== "test") {
    const resetLimit = await hitLimit(`recuperacao:${ip}`, 5, 15 * 60 * 1000);
    if (resetLimit.limited) {
      return { error: loginLockMessage(resetLimit.retryAfterSec) };
    }
  }

  const origem = formData.get("origem") === "perfil" ? ("perfil" as const) : undefined;

  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const last = await prisma.passwordResetToken.findFirst({
      where: { user_id: user.id },
      orderBy: { created_at: "desc" },
    });
    const waitMs = last ? 60_000 - (Date.now() - last.created_at.getTime()) : 0;
    if (waitMs > 0) {
      await setResetFlow({
        step: "codigo",
        email,
        sentAt: last!.created_at.getTime(),
        origem,
      });
      return { success: true };
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
    const token_hash = hashResetCode(user.id, code);
    const expires_at = new Date(Date.now() + 15 * 60 * 1000);

    await prisma.passwordResetToken.deleteMany({ where: { user_id: user.id } });
    await prisma.passwordResetToken.create({
      data: { user_id: user.id, token_hash, expires_at },
    });

    if (!process.env.BREVO_API_KEY || !process.env.BREVO_FROM_EMAIL) {
      console.error("[uaishop] Brevo não configurado.");
      return { error: "O envio de e-mail não está configurado no servidor. Contate o administrador." };
    }

    try {
      const { sendMail, resetPasswordEmailHtml } = await import("@/lib/mailer");
      const userName = displayPersonName(user);
      await sendMail({
        to: email,
        subject: "Código de verificação — UaiShop",
        html: resetPasswordEmailHtml(code, userName),
      });
    } catch (error) {
      console.error("[uaishop] Erro ao enviar e-mail de reset:", error);
      return { error: "Não foi possível enviar o e-mail. Tente novamente em alguns instantes." };
    }
  }

  await setResetFlow({ step: "codigo", email, sentAt: Date.now(), origem });
  return { success: true };
}

export async function verifyResetCode(formData: FormData) {
  const flow = await getResetFlow();
  if (!flow || flow.step !== "codigo") {
    return { error: "Sessão de recuperação inválida. Comece de novo." };
  }

  const code = String(formData.get("codigo") || "").replace(/\D/g, "");
  if (code.length !== 6) {
    return { error: "Informe o código de 6 dígitos enviado no e-mail." };
  }

  const user = await prisma.user.findUnique({
    where: { email: flow.email },
    select: { id: true },
  });
  if (!user) {
    return { error: "Código inválido ou expirado. Solicite um novo." };
  }

  const record = await prisma.passwordResetToken.findFirst({
    where: {
      user_id: user.id,
      used: false,
      expires_at: { gt: new Date() },
    },
    orderBy: { created_at: "desc" },
  });

  if (!record) {
    return { error: "Código inválido ou expirado. Solicite um novo." };
  }

  if (record.tentativas >= 5) {
    await prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { used: true },
    });
    await recordSecurityEvent({
      tipo: "bloqueio_codigo",
      email: flow.email,
      detalhe: "código de senha",
    });
    return { error: "Muitas tentativas incorretas. Solicite um novo código." };
  }

  const token_hash = hashResetCode(user.id, code);
  if (record.token_hash !== token_hash) {
    const tentativas = record.tentativas + 1;
    await prisma.passwordResetToken.update({
      where: { id: record.id },
      data: {
        tentativas,
        used: tentativas >= 5,
      },
    });
    if (tentativas >= 5) {
      await recordSecurityEvent({
        tipo: "bloqueio_codigo",
        email: flow.email,
        detalhe: "código de senha",
      });
      return { error: "Muitas tentativas incorretas. Solicite um novo código." };
    }
    return { error: `Código inválido. Você tem ${5 - tentativas} tentativa(s) restante(s).` };
  }

  await prisma.passwordResetToken.update({
    where: { id: record.id },
    data: { verified: true },
  });
  await setResetFlow({
    step: "senha",
    email: flow.email,
    tokenId: record.id,
    origem: flow.origem,
  });
  return { success: true };
}

export async function resendResetCode() {
  const flow = await getResetFlow();
  if (!flow || flow.step !== "codigo") {
    return { error: "Sessão de recuperação inválida. Comece de novo." };
  }

  const waitMs = flow.sentAt ? 60_000 - (Date.now() - flow.sentAt) : 0;
  if (waitMs > 0) {
    return {
      error: `Aguarde ${Math.ceil(waitMs / 1000)} segundos para reenviar o código.`,
      retryAfter: Math.ceil(waitMs / 1000),
    };
  }

  const formData = new FormData();
  formData.set("email", flow.email);
  if (flow.origem === "perfil") {
    formData.set("origem", "perfil");
  }
  return requestPasswordReset(formData);
}

export async function resetPassword(formData: FormData) {
  const flow = await getResetFlow();
  if (!flow || flow.step !== "senha" || !flow.tokenId) {
    return { error: "Confirme o código do e-mail antes de criar a nova senha." };
  }

  const nova_senha = formData.get("nova_senha") as string;
  const confirmacao = formData.get("confirmacao") as string;

  if (nova_senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  const senhaInvalida = passwordError(nova_senha);
  if (senhaInvalida) {
    return { error: senhaInvalida };
  }

  const record = await prisma.passwordResetToken.findFirst({
    where: {
      id: flow.tokenId,
      used: false,
      verified: true,
      expires_at: { gt: new Date() },
    },
    include: { user: { select: { email: true } } },
  });

  if (!record || record.user.email !== flow.email) {
    await clearResetFlow();
    return { error: "Sessão de recuperação expirada. Comece de novo." };
  }

  const senha_hash = await hashPassword(nova_senha);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.user_id },
      data: { senha_hash, session_version: { increment: 1 } },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { used: true },
    }),
  ]);

  await clearResetFlow();
  await recordSecurityEvent({ tipo: "senha_redefinida", email: flow.email });
  if (flow.origem === "perfil") {
    redirect("/perfil?senha=1");
  }
  redirect("/auth/login?recuperada=1");
}
