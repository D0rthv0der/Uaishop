import Link from "next/link";
import { redirect } from "next/navigation";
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

export const dynamic = "force-dynamic";

const listingInclude = {
  model: { include: { brand: true } },
  cidade: { include: { estado: true } },
  images: listingCoverImages,
  tipo_servico: { select: { nome: true } },
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  if (hasCatalogFilters(params)) {
    redirect(`/tratores?${catalogQueryString(params)}`);
  }

  const session = await getSession();
  const newSince = newListingCutoff();

  const [marcas, servicos, emAlta, recentes, favoriteRows, priceDrops] = await Promise.all([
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
      include: listingInclude,
      orderBy: [{ favorites: { _count: "desc" } }, { created_at: "desc" }],
    }),
    prisma.tractor.findMany({
      where: publicListingWhere,
      include: listingInclude,
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
    }),
    session
      ? prisma.favorite.findMany({
          where: { user_id: session.userId },
          select: { tractor_id: true },
        })
      : Promise.resolve([]),
    prisma.notification.findMany({
      where: { tipo: "queda_preco" },
      orderBy: { created_at: "desc" },
      select: {
        tractor_id: true,
        preco_anterior: true,
        preco_novo: true,
      },
    }),
  ]);

  const previousPrice = mapPreviousPrices(priceDrops);

  function toCard(
    tractor: (typeof emAlta)[number]
  ): HomeListing {
    return {
      id: tractor.id,
      preco: tractor.preco,
      precoAnterior: highlightPreviousPrice(previousPrice, tractor.id, tractor.preco),
      chegouAgora: tractor.created_at >= newSince,
      cidade_estado: formatLocalizacao(tractor.cidade),
      tipo_servico: tractor.tipo_servico.nome,
      images: tractor.images,
      model: tractor.model,
      ano_fabricacao: tractor.ano_fabricacao,
    };
  }

  const destaque = emAlta.slice(0, 12);
  const destaqueIds = new Set(destaque.map((tractor) => tractor.id));
  const outros = recentes.filter((tractor) => !destaqueIds.has(tractor.id));
  const favoriteIds = favoriteRows.map((row) => row.tractor_id);
  const isAuthenticated = Boolean(session);

  return (
    <div>
      <HomeHero />

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:space-y-14 sm:px-6 sm:py-16">
        <OperationTypeCards servicos={sortTipoServicos(servicos)} />

        {destaque.length === 0 ? (
          <section className="rounded-xl border border-earth-200 bg-white px-6 py-16 text-center">
            <p className="font-bold text-earth-900">Nenhum trator anunciado ainda.</p>
            <Link
              href={session ? "/anuncios/novo" : "/auth/register"}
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
