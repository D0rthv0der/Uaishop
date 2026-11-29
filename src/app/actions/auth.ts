"use server";

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { encrypt, getSession, revokeOtherSessions, setSessionCookie } from "@/lib/auth";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomInt } from "crypto";
import { hashPassword, passwordMatches, spendPasswordCheck } from "@/lib/passwordPepper";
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
import { safeNextPath } from "@/lib/safeNextPath";
import { saveUploadBuffer } from "@/lib/storage";
import { MAX_PROFILE_PHOTO_BYTES, readCheckedImage } from "@/lib/imageFile";
import { hitLimit } from "@/lib/requestGuard";
import { recordSecurityEvent } from "@/lib/securityEvent";
import { plainLine } from "@/lib/textGuard";

const CONTA_JA_EXISTE =
  "Não foi possível criar a conta. Se você já tem cadastro, entre ou recupere a senha.";
const CODIGO_RECUSADO = "Código inválido ou expirado. Solicite um novo.";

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
  const email = normalizeLoginEmail(String(formData.get("email") || ""));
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

  if (formData.get("termos") !== "on") {
    return { error: "Aceite os termos de uso e a política de privacidade para criar a conta." };
  }

  const existingUser = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" } },
    select: { id: true },
  });
  if (existingUser) {
    return { error: CONTA_JA_EXISTE };
  }
  if (documento.cpf || documento.cnpj) {
    const documentoUsado = await prisma.user.findFirst({
      where: documento.cpf ? { cpf: documento.cpf } : { cnpj: documento.cnpj! },
      select: { id: true },
    });
    if (documentoUsado) {
      return { error: CONTA_JA_EXISTE };
    }
  }

  const senha_hash = await hashPassword(senha);
  
  let foto_perfil = null;
  const fotoPerfilFile = formData.get("foto_perfil") as File | null;
  if (fotoPerfilFile && fotoPerfilFile.size > 0) {
    const checked = await readCheckedImage(fotoPerfilFile, MAX_PROFILE_PHOTO_BYTES);
    if ("error" in checked) return checked;
    const fileName = `${Date.now()}.${checked.ext}`;
    foto_perfil = await saveUploadBuffer(checked.buffer, fileName, "users");
  }

  let user;
  try {
    user = await prisma.user.create({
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: CONTA_JA_EXISTE };
    }
    console.error("[uaishop] cadastro", error);
    return { error: "Não foi possível criar a conta. Tente novamente." };
  }

  const sessionData = {
    userId: user.id,
    email: user.email,
    nome: displayPersonName(user),
    sv: user.session_version,
  };
  const sessionToken = await encrypt(sessionData);
  await setSessionCookie(sessionToken);
  await recordSecurityEvent({ tipo: "cadastro", ip, email: user.email });
  // Cliente navega com location.assign para limpar cache de prefetch/redirect.
  return { ok: true as const, next: safeNextPath(formData.get("next")) ?? "/" };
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

  const candidates = await prisma.user.findMany({
    where: { email: { equals: email, mode: "insensitive" } },
    orderBy: { created_at: "asc" },
  });
  const matches = [];
  for (const candidate of candidates) {
    const kind = await passwordMatches(senha, candidate.senha_hash);
    if (kind) matches.push({ user: candidate, kind });
  }
  const chosen = matches.find((item) => item.user.is_active) ?? matches[0];
  if (!chosen) {
    if (candidates.length === 0) await spendPasswordCheck(senha);
    await recordFailedLogin(email, ip);
    await recordSecurityEvent({ tipo: "falha_login", ip, email });
    return { error: "E-mail ou senha incorretos." };
  }

  const user = chosen.user;
  if (!user.is_active) {
    await recordFailedLogin(email, ip);
    await recordSecurityEvent({ tipo: "falha_login", ip, email, detalhe: "conta desativada" });
    return { error: "E-mail ou senha incorretos." };
  }

  const emailLivre = !candidates.some(
    (item) => item.id !== user.id && normalizeLoginEmail(item.email) === email
  );
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      session_version: { increment: 1 },
      ...(chosen.kind === "legado" ? { senha_hash: await hashPassword(senha) } : {}),
      ...(user.email !== email && emailLivre ? { email } : {}),
    },
    select: { session_version: true, email: true },
  });

  await prisma.loginAttempt.deleteMany({ where: { email, sucesso: false } });

  const sessionData = {
    userId: user.id,
    email: updated.email,
    nome: displayPersonName(user),
    isAdmin: user.is_admin,
    sv: updated.session_version,
  };
  const sessionToken = await encrypt(sessionData);
  await setSessionCookie(sessionToken);
  await recordSecurityEvent({ tipo: "login", ip, email: user.email });
  // Cliente navega com location.assign para limpar cache de prefetch/redirect.
  if (user.is_admin) return { ok: true as const, next: ADMIN_HOME };
  return { ok: true as const, next: safeNextPath(formData.get("next")) ?? "/" };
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
  const session = await getSession();
  if (session?.userId) {
    try {
      await revokeOtherSessions(session.userId);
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

  const user = await prisma.user.findFirst({
    where: { email: { equals: email, mode: "insensitive" }, is_active: true },
    orderBy: { created_at: "asc" },
  });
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

    let enviou = false;
    if (!process.env.BREVO_API_KEY || !process.env.BREVO_FROM_EMAIL) {
      console.error("[uaishop] Brevo não configurado.");
    } else {
      try {
        const { sendMail, resetPasswordEmailHtml } = await import("@/lib/mailer");
        const userName = displayPersonName(user);
        await sendMail({
          to: email,
          subject: "Código de verificação — UaiShop",
          html: resetPasswordEmailHtml(code, userName),
        });
        enviou = true;
      } catch (error) {
        console.error("[uaishop] Erro ao enviar e-mail de reset:", error);
      }
    }

    if (!enviou) {
      await prisma.passwordResetToken.deleteMany({ where: { user_id: user.id } });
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

  const user = await prisma.user.findFirst({
    where: {
      email: { equals: normalizeLoginEmail(flow.email), mode: "insensitive" },
      is_active: true,
    },
    orderBy: { created_at: "asc" },
    select: { id: true },
  });
  if (!user) {
    hashResetCode("ausente", code);
    return { error: CODIGO_RECUSADO };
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
    hashResetCode(user.id, code);
    return { error: CODIGO_RECUSADO };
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
    return { error: CODIGO_RECUSADO };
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
    }
    return { error: CODIGO_RECUSADO };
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
    include: { user: { select: { email: true, is_active: true } } },
  });

  if (
    !record ||
    !record.user.is_active ||
    normalizeLoginEmail(record.user.email) !== normalizeLoginEmail(flow.email)
  ) {
    await clearResetFlow();
    return { error: "Sessão de recuperação expirada. Comece de novo." };
  }

  const senha_hash = await hashPassword(nova_senha);

  const updated = await prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: record.user_id },
      data: { senha_hash, session_version: { increment: 1 } },
      select: {
        id: true,
        email: true,
        nome: true,
        sobrenome: true,
        is_admin: true,
        session_version: true,
      },
    });
    await tx.passwordResetToken.update({
      where: { id: record.id },
      data: { used: true },
    });
    await tx.deviceSession.deleteMany({ where: { user_id: record.user_id } });
    return user;
  });

  await clearResetFlow();
  await recordSecurityEvent({ tipo: "senha_redefinida", email: flow.email });
  if (flow.origem === "perfil") {
    // Outros aparelhos caem porque a versão mudou. Este navegador recebe um cookie novo.
    const token = await encrypt({
      userId: updated.id,
      email: updated.email,
      nome: displayPersonName(updated),
      isAdmin: updated.is_admin,
      sv: updated.session_version,
    });
    await setSessionCookie(token);
    redirect("/perfil?senha=1");
  }
  redirect("/auth/login?recuperada=1");
}
