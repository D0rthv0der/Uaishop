"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { capitalizeName, isValidPhone, joinPersonName, phoneDigits } from "@/lib/validations";
import { splitDocumento } from "@/lib/documento";
import { saveUploadBuffer } from "@/lib/storage";
import { plainLine } from "@/lib/textGuard";
import { recordSecurityEvent } from "@/lib/securityEvent";

export async function updateProfile(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const firstName = capitalizeName(plainLine(String(formData.get("nome") || ""), 60));
  const lastName = capitalizeName(plainLine(String(formData.get("sobrenome") || ""), 60));
  const nome = joinPersonName(firstName, lastName);
  if (!nome) {
    return { error: "Informe o nome e o sobrenome." };
  }
  const documento = splitDocumento(formData.get("cpf_cnpj") as string);
  if (documento.error) {
    return { error: documento.error };
  }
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

  const account = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { is_admin: true, email: true },
  });
  if (account?.is_admin) {
    return { error: "Contas administrativas não podem ser desativadas por aqui." };
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: { is_active: false, session_version: { increment: 1 } },
  });
  await recordSecurityEvent({
    tipo: "conta_desativada",
    email: account?.email,
  });

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.delete("session");

  return { success: true };
}

