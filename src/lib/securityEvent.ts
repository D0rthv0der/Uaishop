export async function recordSecurityEvent(input: {
  tipo: string;
  ip?: string;
  email?: string;
  detalhe?: string;
}) {
  const tipo = input.tipo.slice(0, 40);
  const email = (input.email || "").slice(0, 120);
  const ip = (input.ip || "").slice(0, 64);
  if (tipo.startsWith("bloqueio") || tipo.startsWith("falha")) {
    console.error(`[uaishop][seguranca] ${tipo}`, { email, ip });
  }
  try {
    const { prisma } = await import("@/lib/prisma");
    await prisma.eventoSeguranca.create({
      data: {
        tipo,
        ip,
        email,
        detalhe: (input.detalhe || "").slice(0, 180),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "falha ao gravar";
    console.error("[uaishop][seguranca] evento não gravado", message);
  }
}
