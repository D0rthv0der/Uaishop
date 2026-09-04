"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { capitalizeName, joinPersonName } from "@/lib/validations";
import { splitDocumento } from "@/lib/documento";
import { saveUploadBuffer } from "@/lib/storage";

export async function updateProfile(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const firstName = capitalizeName(String(formData.get("nome") || "").trim());
  const lastName = capitalizeName(String(formData.get("sobrenome") || "").trim());
  const nome = joinPersonName(firstName, lastName);
  if (!nome) {
    return { error: "Informe o nome e o sobrenome." };
  }
  const documento = splitDocumento(formData.get("cpf_cnpj") as string);
  if (documento.error) {
    return { error: documento.error };
  }
  const { isValidPhone, phoneDigits } = await import("@/lib/validations");
  const telefone = phoneDigits(String(formData.get("telefone") || ""));
  if (!isValidPhone(telefone)) {
    return { error: "Telefone inválido. Digite o DDD e o número (10 ou 11 dígitos)." };
  }

  let foto_perfil: string | undefined | null = undefined;
  const file = formData.get("foto_perfil") as File | null;
  const remove_foto = formData.get("remove_foto") === "true";
  
  if (remove_foto) {
    foto_perfil = null;
  } else if (file && file.size > 0) {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    const fileName = `${session.userId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "") || "foto.jpg"}`;
    foto_perfil = await saveUploadBuffer(buffer, fileName);
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: {
      nome: firstName,
      sobrenome: lastName,
      cpf: documento.cpf,
      cnpj: documento.cnpj,
      telefone,
      ...(foto_perfil !== undefined && { foto_perfil }),
    },
  });

  revalidatePath("/perfil");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deactivateAccount() {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  if (session.isAdmin) {
    return { error: "Contas administrativas não podem ser desativadas por aqui." };
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { is_active: false },
  });

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.delete("session");

  return { success: true };
}

export async function changePassword(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const senha_atual = formData.get("senha_atual") as string;
  const nova_senha = formData.get("nova_senha") as string;
  const confirmacao = formData.get("confirmacao") as string;

  if (!senha_atual || !nova_senha || !confirmacao) {
    return { error: "Preencha todos os campos de senha." };
  }

  if (nova_senha !== confirmacao) {
    return { error: "As senhas não coincidem." };
  }

  if (nova_senha.length < 6) {
    return { error: "A nova senha deve ter pelo menos 6 caracteres." };
  }

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user) return { error: "Usuário não encontrado." };

  const bcrypt = (await import("bcryptjs")).default;
  const valid = await bcrypt.compare(senha_atual, user.senha_hash);
  if (!valid) return { error: "Senha atual incorreta." };

  const senha_hash = await bcrypt.hash(nova_senha, 10);
  await prisma.user.update({
    where: { id: session.userId },
    data: { senha_hash },
  });

  return { success: true };
}
