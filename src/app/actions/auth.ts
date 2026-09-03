"use server";

import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/auth";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "crypto";
import { capitalizeName, displayPersonName, joinPersonName } from "@/lib/validations";
import { splitDocumento } from "@/lib/documento";

export async function registerAction(formData: FormData) {
  const firstName = capitalizeName(String(formData.get("nome") || "").trim());
  const lastName = capitalizeName(String(formData.get("sobrenome") || "").trim());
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
  
  if (!isValidEmail(email)) {
    return { error: "Formato de e-mail inválido." };
  }

  if (!isValidPhone(telefone)) {
    return { error: "Telefone inválido. Digite o DDD e o número (10 ou 11 dígitos)." };
  }

  if (senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return { error: "Este e-mail já está em uso." };
  }

  const senha_hash = await bcrypt.hash(senha, 10);
  
  let foto_perfil = null;
  const fotoPerfilFile = formData.get("foto_perfil") as File | null;
  if (fotoPerfilFile && fotoPerfilFile.size > 0) {
    const { uploadImage } = await import("@/lib/upload");
    const uploadResult = await uploadImage(fotoPerfilFile, "users");
    if (uploadResult.url) {
      foto_perfil = uploadResult.url;
    }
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
  };
  const sessionToken = await encrypt(sessionData);

  const cookieStore = await cookies();
  cookieStore.set("session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24, // 24 hours
    path: "/",
  });

  return { success: true };
}

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const senha = formData.get("senha") as string;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "Credenciais inválidas." };
  }

  const isValid = await bcrypt.compare(senha, user.senha_hash);
  if (!isValid) {
    return { error: "Credenciais inválidas." };
  }

  if (!user.is_active) {
    return { error: "Sua conta está desativada." };
  }

  const sessionData = {
    userId: user.id,
    email: user.email,
    nome: displayPersonName(user),
    isAdmin: user.is_admin,
  };
  const sessionToken = await encrypt(sessionData);

  const cookieStore = await cookies();
  cookieStore.set("session", sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24, // 24 hours
    path: "/",
  });

  return { success: true };
}

export async function logoutAction() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
  const { redirect } = await import("next/navigation");
  redirect("/auth/login");
}

export async function requestPasswordReset(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  if (!email) {
    return { error: "Informe o e-mail cadastrado." };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { success: true };
  }

  const token = randomBytes(32).toString("hex");
  const token_hash = createHash("sha256").update(token).digest("hex");
  const expires_at = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.passwordResetToken.deleteMany({ where: { user_id: user.id } });
  await prisma.passwordResetToken.create({
    data: { user_id: user.id, token_hash, expires_at },
  });

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://uaishop.net.br").replace(/\/$/, "");
  const resetLink = `${appUrl}/auth/resetar-senha?token=${token}`;

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("RESET_LINK (RESEND_API_KEY ausente):", resetLink);
    return {
      error:
        "O envio de e-mail ainda não está configurado no servidor. Peça ao administrador para definir RESEND_API_KEY ou use o link registrado nos logs.",
    };
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(apiKey);
    const from =
      process.env.RESEND_FROM || "Equipe UaiShop <onboarding@resend.dev>";

    const { error: resendError } = await resend.emails.send({
      from,
      to: email,
      subject: "Redefinição de Senha - UaiShop",
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #15803d; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">UaiShop</h1>
        </div>
        <div style="padding: 30px; background-color: #fafaf9;">
          <h2 style="color: #1c1917; margin-top: 0;">Recuperação de Senha</h2>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Olá, <strong>${displayPersonName(user)}</strong>!</p>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Recebemos uma solicitação para redefinir a senha da sua conta no UaiShop.</p>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Clique no botão abaixo para criar uma nova senha. Este link é válido por 15 minutos.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #15803d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Redefinir Minha Senha</a>
          </div>
          <p style="color: #a8a29e; font-size: 14px; word-break: break-all;">${resetLink}</p>
        </div>
      </div>
    `,
    });

    if (resendError) {
      console.error("Resend API Error:", resendError, resetLink);
      return {
        error:
          "Não foi possível enviar o e-mail agora. No plano gratuito o Resend só envia para o e-mail da conta. Verifique a chave ou tente de novo.",
      };
    }
  } catch (error) {
    console.error("Failed to send email:", error);
    return { error: "Erro ao conectar no servidor de e-mail. Tente novamente." };
  }

  return { success: true };
}

export async function resetPassword(formData: FormData) {
  const token = String(formData.get("token") || "");
  const nova_senha = formData.get("nova_senha") as string;
  const confirmacao = formData.get("confirmacao") as string;

  if (nova_senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  if (nova_senha.length < 6) {
    return { error: "A senha deve ter pelo menos 6 caracteres." };
  }

  if (!token || token.length < 16) {
    return { error: "Token inválido ou expirado." };
  }

  const token_hash = createHash("sha256").update(token).digest("hex");
  const record = await prisma.passwordResetToken.findUnique({
    where: { token_hash },
  });

  if (!record || record.used || record.expires_at < new Date()) {
    return { error: "O link de recuperação é inválido ou expirou. Solicite um novo." };
  }

  const senha_hash = await bcrypt.hash(nova_senha, 10);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.user_id },
      data: { senha_hash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { used: true },
    }),
  ]);

  return { success: true };
}
