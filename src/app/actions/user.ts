"use server";

import { unlink } from "fs/promises";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { refreshHomePublicCache } from "@/lib/homeCache";
import { capitalizeName, isValidPhone, joinPersonName, phoneDigits } from "@/lib/validations";
import { splitDocumento } from "@/lib/documento";
import { resolveUploadCandidates, saveUploadBuffer } from "@/lib/storage";
import { plainLine } from "@/lib/textGuard";
import { recordSecurityEvent } from "@/lib/securityEvent";
import { passwordMatches } from "@/lib/passwordPepper";
import { MAX_PROFILE_PHOTO_BYTES, readCheckedImage } from "@/lib/imageFile";

async function removeStoredProfilePhoto(url: string | null | undefined) {
  if (!url?.startsWith("/uploads/")) return;
  for (const filePath of resolveUploadCandidates(url)) {
    await unlink(filePath).catch(() => undefined);
  }
}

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

  const account = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { telefone: true, cpf: true, cnpj: true, senha_hash: true, foto_perfil: true },
  });
  if (!account) {
    return { error: "Entre na sua conta para continuar." };
  }

  const documentoMudou = documento.cpf !== account.cpf || documento.cnpj !== account.cnpj;
  const telefoneMudou = telefone !== account.telefone;
  if (documentoMudou || telefoneMudou) {
    const senha = String(formData.get("senha_atual") || "");
    if (!senha) {
      return { error: "Informe a senha atual para alterar telefone ou documento." };
    }
    if (!(await passwordMatches(senha, account.senha_hash))) {
      return { error: "A senha atual não confere." };
    }
  }

  let foto_perfil: string | undefined | null = undefined;
  const file = formData.get("foto_perfil") as File | null;
  const remove_foto = formData.get("remove_foto") === "true";

  if (remove_foto) {
    foto_perfil = null;
  } else if (file && file.size > 0) {
    const checked = await readCheckedImage(file, MAX_PROFILE_PHOTO_BYTES);
    if ("error" in checked) return checked;
    const fileName = `${session.userId}-${Date.now()}.${checked.ext}`;
    foto_perfil = await saveUploadBuffer(checked.buffer, fileName);
  }

  try {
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
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { error: "Este CPF ou CNPJ já está cadastrado em outra conta." };
    }
    console.error("[uaishop] atualizar perfil", error);
    return { error: "Não foi possível salvar o perfil. Tente novamente." };
  }

  if (foto_perfil !== undefined && foto_perfil !== account.foto_perfil) {
    await removeStoredProfilePhoto(account.foto_perfil);
  }

  revalidatePath("/perfil");
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deactivateAccount(formData: FormData) {
  const session = await getSession();
  if (!session) {
    return { error: "Entre na sua conta para continuar." };
  }

  const account = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { is_admin: true, email: true, senha_hash: true, foto_perfil: true },
  });
  if (!account) {
    return { error: "Entre na sua conta para continuar." };
  }
  if (account.is_admin) {
    return { error: "Contas administrativas não podem ser desativadas por aqui." };
  }

  const senha = String(formData.get("senha_atual") || "");
  if (!senha) {
    return { error: "Informe a senha atual para desativar a conta." };
  }
  if (!(await passwordMatches(senha, account.senha_hash))) {
    return { error: "A senha atual não confere." };
  }

  await prisma.$transaction([
    prisma.tractor.updateMany({
      where: { user_id: session.userId, is_active: true },
      data: { is_active: false },
    }),
    prisma.passwordResetToken.deleteMany({ where: { user_id: session.userId } }),
    prisma.user.update({
      where: { id: session.userId },
      data: { is_active: false, foto_perfil: null, session_version: { increment: 1 } },
    }),
  ]);
  await removeStoredProfilePhoto(account.foto_perfil);
  refreshHomePublicCache();
  revalidatePath("/");
  revalidatePath("/tratores");
  revalidatePath("/anuncios");
  await recordSecurityEvent({
    tipo: "conta_desativada",
    email: account?.email,
  });

  const { cookies } = await import("next/headers");
  const cookieStore = await cookies();
  cookieStore.delete("session");

  return { success: true };
}

