import Link from "next/link";
import { redirect } from "next/navigation";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatLocalizacao } from "@/lib/estados";
import {
  catalogQueryString,
  hasCatalogFilters,
  publicListingWhere,
  type CatalogSearchParams,
} from "@/lib/catalogQuery";
import { listingCoverImages } from "@/lib/listingMedia";
import { sortHomeBrands } from "@/lib/brandLogo";
import { sortTipoServicos } from "@/lib/operationTypes";
import { HomeHero } from "@/components/HomeHero";
import { OperationTypeCards } from "@/components/OperationTypeCards";
import { HomeListingGrid } from "@/components/HomeListingGrid";
import { HomeBrands } from "@/components/HomeBrands";
import type { HomeListing } from "@/components/HomeListingCard";
import {
  highlightPreviousPrice,
  mapPreviousPrices,
  newListingCutoff,
} from "@/lib/listingHighlights";
import { sessionAwareHref } from "@/lib/loginPath";

const HOME_HIGHLIGHT_TAKE = 12;
const HOME_OTHER_TAKE = 12;

const listingInclude = {
  model: { include: { brand: true } },
  cidade: { include: { estado: true } },
  images: listingCoverImages,
  tipo_servico: { select: { nome: true } },
};

/**
 * Cache só de ranking/facetas — preços e fotos dos cards vêm frescos a cada request
 * (senão o selo "Baixou o preço" some com preço antigo em cache).
 */
const getHomeShellData = unstable_cache(
  async () => {
    const [marcas, servicos, emAltaIds, recentIds] = await Promise.all([
      prisma.brand.findMany({
        where: { is_active: true },
        orderBy: { nome: "asc" },
        select: { nome: true, logo_url: true },
      }),
      prisma.tipoServico.findMany({
        orderBy: { nome: "asc" },
        select: { nome: true },
      }),
      prisma.tractor.findMany({
        where: publicListingWhere,
        select: { id: true },
        orderBy: [{ favorites: { _count: "desc" } }, { created_at: "desc" }],
        take: HOME_HIGHLIGHT_TAKE,
      }),
      prisma.tractor.findMany({
        where: publicListingWhere,
        select: { id: true },
        orderBy: [{ created_at: "desc" }, { id: "desc" }],
        take: HOME_HIGHLIGHT_TAKE + HOME_OTHER_TAKE,
      }),
    ]);
    return {
      marcas,
      servicos,
      emAltaIds: emAltaIds.map((row) => row.id),
      recentIds: recentIds.map((row) => row.id),
    };
  },
  ["home-shell-data"],
  { revalidate: 60, tags: ["home-public"] }
);

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams & { aviso?: string }>;
}) {
  const params = await searchParams;
  if (hasCatalogFilters(params)) {
    redirect(`/tratores?${catalogQueryString(params)}`);
  }

  const session = await getSession();
  const newSince = newListingCutoff();
  const { marcas, servicos, emAltaIds, recentIds } = await getHomeShellData();

  const orderedIds = [
    ...emAltaIds,
    ...recentIds.filter((id) => !emAltaIds.includes(id)),
  ].slice(0, HOME_HIGHLIGHT_TAKE + HOME_OTHER_TAKE);

  const listings =
    orderedIds.length === 0
      ? []
      : await prisma.tractor.findMany({
          where: { id: { in: orderedIds }, ...publicListingWhere },
          include: listingInclude,
        });

  const byId = new Map(listings.map((tractor) => [tractor.id, tractor]));
  const destaque = emAltaIds
    .map((id) => byId.get(id))
    .filter((tractor): tractor is NonNullable<typeof tractor> => Boolean(tractor));
  const destaqueIds = new Set(destaque.map((tractor) => tractor.id));
  const outros = recentIds
    .map((id) => byId.get(id))
    .filter(
      (tractor): tractor is NonNullable<typeof tractor> =>
        Boolean(tractor) && !destaqueIds.has(tractor!.id)
    )
    .slice(0, HOME_OTHER_TAKE);

  const listingIds = [...destaque, ...outros].map((tractor) => tractor.id);

  const [favoriteRows, priceDrops] = await Promise.all([
    session && listingIds.length > 0
      ? prisma.favorite.findMany({
          where: {
            user_id: session.userId,
            tractor_id: { in: listingIds },
          },
          select: { tractor_id: true },
        })
      : Promise.resolve([]),
    listingIds.length === 0
      ? Promise.resolve([])
      : prisma.notification.findMany({
          where: { tipo: "queda_preco", tractor_id: { in: listingIds } },
          orderBy: { created_at: "desc" },
          take: listingIds.length * 3,
          select: {
            tractor_id: true,
            preco_anterior: true,
            preco_novo: true,
          },
        }),
  ]);

  const previousPrice = mapPreviousPrices(priceDrops);

  function toCard(
    tractor: (typeof destaque)[number]
  ): HomeListing {
    return {
      id: tractor.id,
      preco: tractor.preco,
      precoAnterior: highlightPreviousPrice(
        previousPrice,
        tractor.id,
        tractor.preco,
        tractor.preco_anterior
      ),
      chegouAgora: tractor.created_at >= newSince,
      cidade_estado: formatLocalizacao(tractor.cidade),
      tipo_servico: tractor.tipo_servico.nome,
      images: tractor.images,
      model: tractor.model,
      ano_fabricacao: tractor.ano_fabricacao,
    };
  }

  const favoriteIds = favoriteRows.map((row) => row.tractor_id);
  const isAuthenticated = Boolean(session);

  return (
    <div>
      {params.aviso === "acesso" && (
        <div className="border-b border-accent-200 bg-accent-50 px-4 py-3 text-center text-sm font-semibold text-accent-800">
          Você não tem permissão para acessar a área de administração.
        </div>
      )}
      <HomeHero />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-16">
        <OperationTypeCards servicos={sortTipoServicos(servicos)} />

        {destaque.length === 0 ? (
          <section className="rounded-xl border border-earth-200 bg-white px-6 py-16 text-center">
            <p className="font-bold text-earth-900">Nenhum trator anunciado ainda.</p>
            <Link
              href={sessionAwareHref("/anuncios/novo", isAuthenticated)}
              prefetch={false}
              className="mt-4 inline-block font-bold text-primary-700"
            >
              Anunciar o primeiro
            </Link>
          </section>
        ) : (
          <section>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-xl font-extrabold text-earth-900 sm:text-2xl">
                Em alta na UaiShop
              </h2>
              <Link href="/tratores" className="shrink-0 text-sm font-bold text-primary-700 hover:text-primary-800">
                Ver todos os tratores
              </Link>
            </div>
            <HomeListingGrid
              items={destaque.map(toCard)}
              favoriteIds={favoriteIds}
              isAuthenticated={isAuthenticated}
            />
          </section>
        )}

        {outros.length > 0 ? (
          <section>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="text-xl font-extrabold text-earth-900 sm:text-2xl">
                Outros anúncios
              </h2>
              <Link href="/tratores" className="shrink-0 text-sm font-bold text-primary-700 hover:text-primary-800">
                Ver todos os tratores
              </Link>
            </div>
            <HomeListingGrid
              items={outros.map(toCard)}
              favoriteIds={favoriteIds}
              isAuthenticated={isAuthenticated}
            />
          </section>
        ) : null}

        <HomeBrands
          items={sortHomeBrands(marcas).map((marca) => ({
            nome: marca.nome,
            logo_url: marca.logo_url,
            href: `/tratores?marca=${encodeURIComponent(marca.nome)}`,
          }))}
        />
      </div>
    </div>
  );
}
