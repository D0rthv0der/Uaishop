"use server";

import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/auth";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { isValidCpfCnpj, capitalizeName } from "@/lib/validations";

export async function registerAction(formData: FormData) {
  const rawNome = formData.get("nome") as string;
  const nome = capitalizeName(rawNome);
  const email = formData.get("email") as string;
  const telefone = formData.get("telefone") as string;
  const cpf_cnpj = formData.get("cpf_cnpj") as string | null;
  const senha = formData.get("senha") as string;
  const confirmacao = formData.get("confirmacao") as string;

  if (cpf_cnpj && cpf_cnpj.trim() !== "") {
    const { isValidCpfCnpj } = await import("@/lib/validations");
    if (!isValidCpfCnpj(cpf_cnpj)) {
      return { error: "CPF ou CNPJ inválido." };
    }
  }

  const { isValidPhone, isValidEmail } = await import("@/lib/validations");
  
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
      nome,
      email,
      telefone,
      cpf_cnpj,
      senha_hash,
      foto_perfil,
    },
  });

  const sessionData = { userId: user.id, email: user.email, nome: user.nome };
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

  const sessionData = { userId: user.id, email: user.email, nome: user.nome, isAdmin: user.is_admin };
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
  const email = formData.get("email") as string;
  const { prisma } = await import("@/lib/prisma");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Retornamos sucesso fake para evitar vazamento de e-mails cadastrados (Segurança)
    return { success: true };
  }

  // Gera token válido por 15 minutos
  const resetToken = await encrypt({ 
    userId: user.id, 
    email: user.email, 
    purpose: "reset",
    exp: Date.now() + 15 * 60 * 1000 
  });

  const resetLink = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/resetar-senha?token=${resetToken}`;

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden;">
        <div style="background-color: #f59e0b; padding: 20px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">UaiShop</h1>
        </div>
        <div style="padding: 30px; background-color: #fafaf9;">
          <h2 style="color: #1c1917; margin-top: 0;">Recuperação de Senha</h2>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Olá, <strong>${user.nome}</strong>!</p>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Recebemos uma solicitação para redefinir a senha da sua conta no UaiShop.</p>
          <p style="color: #57534e; font-size: 16px; line-height: 1.5;">Clique no botão abaixo para criar uma nova senha. Este link é válido por 15 minutos.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #15803d; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Redefinir Minha Senha</a>
          </div>
          
          <p style="color: #a8a29e; font-size: 14px; margin-bottom: 0;">Se você não solicitou essa alteração, pode ignorar este e-mail em segurança.</p>
        </div>
        <div style="background-color: #f5f5f4; padding: 15px; text-align: center; color: #78716c; font-size: 12px;">
          &copy; ${new Date().getFullYear()} UaiShop - Plataforma de Tratores.
        </div>
      </div>
    `;

    const { data, error: resendError } = await resend.emails.send({
      from: 'Equipe UaiShop <onboarding@resend.dev>',
      to: email, // Envia para o email do usuário
      subject: 'Redefinição de Senha - UaiShop',
      html: emailHtml
    });

    if (resendError) {
      console.error("Resend API Error:", resendError);
      return { error: "Erro no provedor (Resend): " + resendError.message };
    }
  } catch (error) {
    console.error("Failed to send email:", error);
    return { error: "Erro fatal ao conectar no servidor de e-mail." };
  }

  return { success: true };
}

export async function resetPassword(formData: FormData) {
  const token = formData.get("token") as string;
  const nova_senha = formData.get("nova_senha") as string;
  const confirmacao = formData.get("confirmacao") as string;

  if (nova_senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  if (nova_senha.length < 6) {
    return { error: "A senha deve ter pelo menos 6 caracteres." };
  }

  const { decrypt } = await import("@/lib/auth");
  const payload = await decrypt(token);

  if (!payload || payload.purpose !== "reset") {
    return { error: "Token inválido ou expirado." };
  }

  if (payload.exp && Date.now() > (payload.exp as number)) {
    return { error: "O link de recuperação expirou. Solicite um novo." };
  }

  const { prisma } = await import("@/lib/prisma");
  const senha_hash = await bcrypt.hash(nova_senha, 10);

  await prisma.user.update({
    where: { id: payload.userId as string },
    data: { senha_hash },
  });

  return { success: true };
}
