import { publicListingWhere } from "@/lib/catalogQuery";
import { LISTING_MEDIA_ANUNCIO } from "@/lib/listingMedia";
import { prisma } from "@/lib/prisma";
import { displayPersonName } from "@/lib/validations";
import { priceDropEmailHtml, publicEmailUrl, sendMail } from "@/lib/mailer";
import { formatBRL } from "@/lib/money";

export const PRICE_MONITOR_INTERVAL_MS = 5 * 60 * 1000;

async function sendPriceDropEmail(params: {
  email: string;
  nome: string;
  titulo: string;
  tractorId: string;
  oldPrice: number;
  newPrice: number;
}): Promise<boolean> {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_FROM_EMAIL) return false;

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const cover = await prisma.tractorImage.findFirst({
      where: { tractor_id: params.tractorId, tipo: LISTING_MEDIA_ANUNCIO },
      orderBy: { created_at: "asc" },
      select: { image_url: true },
    });
    const photoUrl = cover?.image_url.startsWith("/uploads/")
      ? publicEmailUrl(cover.image_url)
      : "";
    await sendMail({
      to: params.email,
      subject: `Preço reduziu: ${params.titulo}`,
      html: priceDropEmailHtml({
        nome: params.nome,
        titulo: params.titulo,
        tractorUrl: `${appUrl}/anuncios/${params.tractorId}`,
        oldPrice: formatBRL(params.oldPrice),
        newPrice: formatBRL(params.newPrice),
        photoUrl,
      }),
    });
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
      mensagem: `O trator ${params.titulo} saiu de ${formatBRL(params.oldPrice)} para ${formatBRL(params.newPrice)}.`,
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

  const aberto = await prisma.tractor.count({
    where: { id: tractorId, ...publicListingWhere },
  });
  if (!aberto) return { created: 0 };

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
    where: { tractor: publicListingWhere },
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
