"use server";

import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { writeFile } from "fs/promises";
import path from "path";
import { capitalizeName } from "@/lib/validations";

export async function updateProfile(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Não autenticado." };
  }

  const rawNome = formData.get("nome") as string;
  const nome = capitalizeName(rawNome);
  const cpf_cnpj = formData.get("cpf_cnpj") as string;
  const telefone = formData.get("telefone") as string;

  if (cpf_cnpj && cpf_cnpj.trim() !== "") {
    const { isValidCpfCnpj } = await import("@/lib/validations");
    if (!isValidCpfCnpj(cpf_cnpj)) {
      return { error: "CPF ou CNPJ inválido." };
    }
  }

  const { isValidPhone } = await import("@/lib/validations");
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
    
    const fileName = `${session.userId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "")}`;
    const filePath = path.join(process.cwd(), "public", "uploads", fileName);
    
    await writeFile(filePath, buffer);
    foto_perfil = `/uploads/${fileName}`;
  }

  await prisma.user.update({
    where: { id: session.userId },
    data: {
      nome,
      cpf_cnpj: cpf_cnpj || null,
      telefone,
      ...(foto_perfil !== undefined && { foto_perfil }),
    },
  });

  revalidatePath("/perfil");
  return { success: true };
}
