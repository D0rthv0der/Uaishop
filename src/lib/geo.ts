import { prisma } from "@/lib/prisma";
import { capitalizeName } from "@/lib/validations";

export async function upsertCidade(nomeRaw: string, estadoUfRaw: string) {
  const nome = capitalizeName(nomeRaw.trim());
  const estado_uf = estadoUfRaw.trim().toUpperCase();

  if (!nome || !estado_uf) {
    return { error: "Informe a cidade e o estado." as const };
  }

  const estado = await prisma.estado.findUnique({ where: { uf: estado_uf } });
  if (!estado) {
    return { error: "Estado inválido." as const };
  }

  const cidade = await prisma.cidade.upsert({
    where: { nome_estado_uf: { nome, estado_uf } },
    update: {},
    create: { nome, estado_uf },
  });

  return { cidade };
}

export async function upsertPais(nomeRaw: string) {
  const nome = nomeRaw.trim();
  if (!nome) return { error: "Informe o país." as const };

  const pais = await prisma.pais.upsert({
    where: { nome },
    update: {},
    create: { nome },
  });

  return { pais };
}
