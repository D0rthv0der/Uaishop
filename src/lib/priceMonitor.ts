import { prisma } from "@/lib/prisma";
import { displayPersonName } from "@/lib/validations";

export const PRICE_MONITOR_INTERVAL_MS = 5 * 60 * 1000;

const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(n);

async function sendPriceDropEmail(params: {
  email: string;
  nome: string;
  titulo: string;
  tractorId: string;
  oldPrice: number;
  newPrice: number;
}): Promise<boolean> {
  if (!process.env.RESEND_API_KEY) return false;

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const { error } = await resend.emails.send({
      from: "Equipe UaiShop <onboarding@resend.dev>",
      to: params.email,
      subject: `Queda de preço: ${params.titulo}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color:#15803d">Boa notícia, ${params.nome}!</h2>
          <p>O trator favoritado <strong>${params.titulo}</strong> teve redução de preço.</p>
          <p>De <s>${money(params.oldPrice)}</s> para <strong>${money(params.newPrice)}</strong>.</p>
          <p><a href="${appUrl}/anuncios/${params.tractorId}" style="background:#15803d;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block;">Ver anúncio</a></p>
        </div>
      `,
    });

    if (error) {
      console.error("Falha ao notificar queda de preço:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Falha ao notificar queda de preço:", error);
    return false;
  }
}

async function upsertPriceDropNotification(params: {
  userId: string;
  userNome: string;
  userEmail: string;
  tractorId: string;
  titulo: string;
  oldPrice: number;
  newPrice: number;
}): Promise<boolean> {
  const existing = await prisma.notification.findFirst({
    where: {
      user_id: params.userId,
      tractor_id: params.tractorId,
      tipo: "queda_preco",
      preco_novo: params.newPrice,
      lida: false,
    },
  });

  if (existing) {
    if (!existing.email_enviado) {
      const sent = await sendPriceDropEmail({
        email: params.userEmail,
        nome: params.userNome,
        titulo: params.titulo,
        tractorId: params.tractorId,
        oldPrice: params.oldPrice,
        newPrice: params.newPrice,
      });
      if (sent) {
        await prisma.notification.update({
          where: { id: existing.id },
          data: { email_enviado: true },
        });
      }
    }
    return false;
  }

  const emailEnviado = await sendPriceDropEmail({
    email: params.userEmail,
    nome: params.userNome,
    titulo: params.titulo,
    tractorId: params.tractorId,
    oldPrice: params.oldPrice,
    newPrice: params.newPrice,
  });

  await prisma.notification.create({
    data: {
      user_id: params.userId,
      tractor_id: params.tractorId,
      tipo: "queda_preco",
      titulo: `Queda de preço: ${params.titulo}`,
      mensagem: `O trator ${params.titulo} saiu de ${money(params.oldPrice)} para ${money(params.newPrice)}.`,
      preco_anterior: params.oldPrice,
      preco_novo: params.newPrice,
      email_enviado: emailEnviado,
    },
  });

  return true;
}

export async function notifyPriceDropForTractor(
  tractorId: string,
  oldPrice: number,
  newPrice: number,
  titulo: string
) {
  if (newPrice >= oldPrice) return { created: 0 };

  const favorites = await prisma.favorite.findMany({
    where: { tractor_id: tractorId },
    include: { user: { select: { id: true, email: true, nome: true, sobrenome: true } } },
  });

  let created = 0;
  for (const fav of favorites) {
    const didCreate = await upsertPriceDropNotification({
      userId: fav.user_id,
      userNome: displayPersonName(fav.user),
      userEmail: fav.user.email,
      tractorId,
      titulo,
      oldPrice,
      newPrice,
    });
    if (didCreate) created += 1;
  }

  return { created };
}

export async function scanFavoritePriceDrops() {
  const favorites = await prisma.favorite.findMany({
    where: { tractor: { is_active: true } },
    include: {
      tractor: { select: { id: true, preco: true, titulo: true } },
      user: { select: { email: true, nome: true, sobrenome: true } },
    },
  });

  let created = 0;
  for (const fav of favorites) {
    if (fav.tractor.preco >= fav.preco_no_momento) continue;

    const didCreate = await upsertPriceDropNotification({
      userId: fav.user_id,
      userNome: displayPersonName(fav.user),
      userEmail: fav.user.email,
      tractorId: fav.tractor_id,
      titulo: fav.tractor.titulo,
      oldPrice: fav.preco_no_momento,
      newPrice: fav.tractor.preco,
    });
    if (didCreate) created += 1;
  }

  return created;
}

export async function runPeriodicPriceMonitor(force = false) {
  const state = await prisma.monitoramentoPreco.upsert({
    where: { id: "unico" },
    create: { id: "unico", last_run_at: new Date(0) },
    update: {},
  });

  const elapsed = Date.now() - state.last_run_at.getTime();
  if (!force && elapsed < PRICE_MONITOR_INTERVAL_MS) {
    return { skipped: true, created: 0 };
  }

  const created = await scanFavoritePriceDrops();
  await prisma.monitoramentoPreco.update({
    where: { id: "unico" },
    data: { last_run_at: new Date() },
  });

  return { skipped: false, created };
}
