import { Prisma } from "@prisma/client";
import { publicListingWhere } from "@/lib/catalogQuery";
import { LISTING_MEDIA_ANUNCIO } from "@/lib/listingMedia";
import { prisma } from "@/lib/prisma";
import { displayPersonName } from "@/lib/validations";
import { priceDropEmailHtml, publicEmailUrl, sendMail } from "@/lib/mailer";
import { formatBRL } from "@/lib/money";

export const PRICE_MONITOR_INTERVAL_MS = 5 * 60 * 1000;
const EMAIL_CONCURRENCY = 3;

type DropTarget = {
  userId: string;
  userNome: string;
  userEmail: string;
  tractorId: string;
  titulo: string;
  oldPrice: number;
  newPrice: number;
};

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Array.from(
    { length: Math.min(limit, items.length) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

async function loadCoverPhotoUrls(tractorIds: string[]) {
  const unique = [...new Set(tractorIds)];
  if (unique.length === 0) return new Map<string, string>();

  const images = await prisma.tractorImage.findMany({
    where: { tractor_id: { in: unique }, tipo: LISTING_MEDIA_ANUNCIO },
    orderBy: { created_at: "asc" },
    select: { tractor_id: true, image_url: true },
  });

  const map = new Map<string, string>();
  for (const image of images) {
    if (!map.has(image.tractor_id) && image.image_url.startsWith("/uploads/")) {
      map.set(image.tractor_id, publicEmailUrl(image.image_url));
    }
  }
  return map;
}

async function sendPriceDropEmail(params: {
  email: string;
  nome: string;
  titulo: string;
  tractorId: string;
  oldPrice: number;
  newPrice: number;
  photoUrl?: string;
}): Promise<boolean> {
  if (!process.env.BREVO_API_KEY || !process.env.BREVO_FROM_EMAIL) return false;

  try {
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    let photoUrl = params.photoUrl ?? "";
    if (!photoUrl) {
      const cover = await prisma.tractorImage.findFirst({
        where: { tractor_id: params.tractorId, tipo: LISTING_MEDIA_ANUNCIO },
        orderBy: { created_at: "asc" },
        select: { image_url: true },
      });
      photoUrl = cover?.image_url.startsWith("/uploads/")
        ? publicEmailUrl(cover.image_url)
        : "";
    }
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

async function processPriceDrops(targets: DropTarget[]): Promise<number> {
  if (targets.length === 0) return 0;

  const existing = await prisma.notification.findMany({
    where: {
      tipo: "queda_preco",
      lida: false,
      OR: targets.map((target) => ({
        user_id: target.userId,
        tractor_id: target.tractorId,
        preco_novo: target.newPrice,
      })),
    },
    select: {
      id: true,
      user_id: true,
      tractor_id: true,
      preco_novo: true,
      email_enviado: true,
    },
  });

  const existingKey = new Map(
    existing.map((row) => [
      `${row.user_id}:${row.tractor_id}:${row.preco_novo}`,
      row,
    ])
  );

  const coverUrls = await loadCoverPhotoUrls(targets.map((t) => t.tractorId));

  const createdFlags = await mapPool(targets, EMAIL_CONCURRENCY, async (target) => {
    const key = `${target.userId}:${target.tractorId}:${target.newPrice}`;
    const open = existingKey.get(key);
    const photoUrl = coverUrls.get(target.tractorId) ?? "";

    if (open) {
      if (!open.email_enviado) {
        const sent = await sendPriceDropEmail({
          email: target.userEmail,
          nome: target.userNome,
          titulo: target.titulo,
          tractorId: target.tractorId,
          oldPrice: target.oldPrice,
          newPrice: target.newPrice,
          photoUrl,
        });
        if (sent) {
          await prisma.notification.update({
            where: { id: open.id },
            data: { email_enviado: true },
          });
        }
      }
      return 0;
    }

    const emailEnviado = await sendPriceDropEmail({
      email: target.userEmail,
      nome: target.userNome,
      titulo: target.titulo,
      tractorId: target.tractorId,
      oldPrice: target.oldPrice,
      newPrice: target.newPrice,
      photoUrl,
    });

    try {
      await prisma.notification.create({
        data: {
          user_id: target.userId,
          tractor_id: target.tractorId,
          tipo: "queda_preco",
          titulo: `Queda de preço: ${target.titulo}`,
          mensagem: `O trator ${target.titulo} saiu de ${formatBRL(target.oldPrice)} para ${formatBRL(target.newPrice)}.`,
          preco_anterior: target.oldPrice,
          preco_novo: target.newPrice,
          email_enviado: emailEnviado,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return 0;
      }
      throw error;
    }
    return 1;
  });

  return createdFlags.reduce<number>((sum, flag) => sum + flag, 0);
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
    where: {
      tractor_id: tractorId,
      preco_no_momento: { gt: newPrice },
      user: { is_active: true },
    },
    include: {
      user: { select: { email: true, nome: true, sobrenome: true } },
    },
  });

  const created = await processPriceDrops(
    favorites.map((fav) => ({
      userId: fav.user_id,
      userNome: displayPersonName(fav.user),
      userEmail: fav.user.email,
      tractorId,
      titulo,
      oldPrice: fav.preco_no_momento,
      newPrice,
    }))
  );

  return { created };
}

export async function scanFavoritePriceDrops() {
  // Filtra quedas no SQL (evita carregar todos os favoritos só para descartar).
  const drops = await prisma.$queryRaw<
    {
      user_id: string;
      tractor_id: string;
      preco_no_momento: number;
      preco: number;
      titulo: string;
      email: string;
      nome: string;
      sobrenome: string | null;
    }[]
  >`
    SELECT
      f."user_id",
      f."tractor_id",
      f."preco_no_momento",
      t."preco",
      t."titulo",
      u."email",
      u."nome",
      u."sobrenome"
    FROM "Favorite" f
    INNER JOIN "Tractor" t ON t."id" = f."tractor_id"
    INNER JOIN "User" u ON u."id" = f."user_id"
    INNER JOIN "Model" m ON m."id" = t."model_id"
    INNER JOIN "Brand" b ON b."id" = m."brand_id"
    WHERE t."is_active" = true
      AND u."is_active" = true
      AND m."is_active" = true
      AND b."is_active" = true
      AND t."preco" < f."preco_no_momento"
  `;

  return processPriceDrops(
    drops.map((row) => ({
      userId: row.user_id,
      userNome: displayPersonName({
        nome: row.nome,
        sobrenome: row.sobrenome,
      }),
      userEmail: row.email,
      tractorId: row.tractor_id,
      titulo: row.titulo,
      oldPrice: row.preco_no_momento,
      newPrice: row.preco,
    }))
  );
}

export async function runPeriodicPriceMonitor(force = false) {
  const now = new Date();
  await prisma.monitoramentoPreco.upsert({
    where: { id: "unico" },
    create: { id: "unico", last_run_at: new Date(0) },
    update: {},
  });

  if (!force) {
    const claimed = await prisma.monitoramentoPreco.updateMany({
      where: {
        id: "unico",
        last_run_at: { lt: new Date(now.getTime() - PRICE_MONITOR_INTERVAL_MS) },
      },
      data: { last_run_at: now },
    });
    if (claimed.count !== 1) {
      return { skipped: true, created: 0 };
    }
  } else {
    await prisma.monitoramentoPreco.update({
      where: { id: "unico" },
      data: { last_run_at: now },
    });
  }

  try {
    const created = await scanFavoritePriceDrops();
    return { skipped: false, created };
  } catch (error) {
    await prisma.monitoramentoPreco
      .update({
        where: { id: "unico" },
        data: { last_run_at: new Date(0) },
      })
      .catch(() => undefined);
    throw error;
  }
}
