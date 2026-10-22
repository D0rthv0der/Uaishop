const memoryBuckets = new Map<string, number[]>();
let avisouFalha = false;
let ultimaLimpeza = 0;

export function decideLimit(marks: number[], max: number, windowMs: number, now: number) {
  const recent = marks.filter((time) => now - time < windowMs).sort((a, b) => a - b);
  if (recent.length >= max) {
    const oldest = recent[0] ?? now;
    return {
      limited: true,
      retryAfterSec: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
      marks: recent,
    };
  }
  recent.push(now);
  return { limited: false, retryAfterSec: 0, marks: recent };
}

function marksFromJson(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is number => typeof item === "number" && Number.isFinite(item));
}

function hitLimitMemory(key: string, max: number, windowMs: number, now: number) {
  const decision = decideLimit(memoryBuckets.get(key) ?? [], max, windowMs, now);
  memoryBuckets.set(key, decision.marks);
  if (memoryBuckets.size > 10000) {
    const first = memoryBuckets.keys().next().value;
    if (first) memoryBuckets.delete(first);
  }
  return { limited: decision.limited, retryAfterSec: decision.retryAfterSec };
}

async function hitLimitStored(key: string, max: number, windowMs: number, now: number) {
  const { prisma } = await import("@/lib/prisma");
  const decision = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${key})::bigint)`;
    const row = await tx.limitePedido.findUnique({ where: { chave: key } });
    const next = decideLimit(marksFromJson(row?.marcas), max, windowMs, now);
    await tx.limitePedido.upsert({
      where: { chave: key },
      create: { chave: key, marcas: next.marks },
      update: { marcas: next.marks },
    });
    return { limited: next.limited, retryAfterSec: next.retryAfterSec };
  });

  if (now - ultimaLimpeza > 5 * 60 * 1000) {
    ultimaLimpeza = now;
    await prisma.limitePedido.deleteMany({
      where: { atualizado_em: { lt: new Date(now - 2 * 60 * 60 * 1000) } },
    });
  }

  return decision;
}

export async function hitLimit(key: string, max: number, windowMs: number, now = Date.now()) {
  const chave = key.slice(0, 120);
  if (process.env.NODE_ENV === "test") {
    return hitLimitMemory(chave, max, windowMs, now);
  }
  try {
    return await hitLimitStored(chave, max, windowMs, now);
  } catch {
    if (!avisouFalha) {
      avisouFalha = true;
      console.error("[uaishop] limite de pedidos ficou na memória");
    }
    return hitLimitMemory(chave, max, windowMs, now);
  }
}
