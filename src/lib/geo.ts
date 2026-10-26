import { prisma } from "@/lib/prisma";
import { plainLine } from "@/lib/textGuard";
import { capitalizeName } from "@/lib/validations";

const MAX_CITY_NAME = 80;

export async function upsertCidade(nomeRaw: string, estadoUfRaw: string) {
  const bruto = nomeRaw.trim().replace(/\s+/g, " ");
  if (bruto.length > MAX_CITY_NAME) {
    return { error: "O nome da cidade deve ter no máximo 80 caracteres." as const };
  }
  const nome = capitalizeName(plainLine(bruto, MAX_CITY_NAME));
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
