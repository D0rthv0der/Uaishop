import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatLocalizacao } from "@/lib/estados";
import {
  buildTractorWhere,
  tractorCardInclude,
  tractorOrderBy,
  type CatalogSearchParams,
} from "@/lib/catalogQuery";
import { Breadcrumb, type BreadcrumbItem } from "@/components/Breadcrumb";
import CatalogClient from "../CatalogClient";
import { sortHomeBrands } from "@/lib/brandLogo";
import { sortTipoServicos } from "@/lib/operationTypes";
import {
  highlightPreviousPrice,
  mapPreviousPrices,
  newListingCutoff,
} from "@/lib/listingHighlights";

function listingCrumbs(params: CatalogSearchParams) {
  const items: BreadcrumbItem[] = [
    { href: "/", label: "Início" },
    { href: "/tratores", label: "Tratores" },
  ];
  if (params.marca?.trim()) {
    items.push({ label: params.marca.trim() });
  } else if (params.tipo_servico?.trim()) {
    items.push({ label: params.tipo_servico.trim() });
  } else if (params.estado?.trim()) {
    items.push({ label: params.estado.trim().toUpperCase() });
  } else if (params.q?.trim()) {
    items.push({ label: params.q.trim() });
  }
  return items;
}

export default async function TratoresPage({
  searchParams,
}: {
  searchParams: Promise<CatalogSearchParams>;
}) {
  const params = await searchParams;
  const session = await getSession();
  const where = buildTractorWhere(params);
  const newSince = newListingCutoff();

  const [tractors, favoriteRows, models, servicos, marcas, priceDrops] = await Promise.all([
    prisma.tractor.findMany({
      where,
      include: tractorCardInclude,
      orderBy: tractorOrderBy(params.ordem),
    }),
    session
      ? prisma.favorite.findMany({
          where: { user_id: session.userId },
          select: { tractor_id: true },
        })
      : Promise.resolve([]),
    prisma.model.findMany({
      where: { is_active: true },
      select: { tracao: true, transmissao: true, combustivel: true },
    }),
    prisma.tipoServico.findMany({
      orderBy: { nome: "asc" },
      select: { nome: true },
    }),
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
      select: { nome: true, logo_url: true },
    }),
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

  const filterOptions = {
    marcas: sortHomeBrands(marcas).map((marca) => ({
      nome: marca.nome,
      logo_url: marca.logo_url,
    })),
    tracoes: [...new Set(models.map((model) => model.tracao))].sort(),
    transmissoes: [...new Set(models.map((model) => model.transmissao))].sort(),
    combustiveis: [...new Set(models.map((model) => model.combustivel))].sort(),
    servicos: sortTipoServicos(servicos).map((servico) => servico.nome),
  };

  return (
    <Suspense fallback={<div className="p-8">Carregando tratores...</div>}>
      <div className="mx-auto w-full max-w-7xl px-4 pt-3 sm:px-6 sm:pt-6">
        <Breadcrumb items={listingCrumbs(params)} />
      </div>
      <CatalogClient
        tractors={tractors.map((tractor) => ({
          ...tractor,
          cidade_estado: formatLocalizacao(tractor.cidade),
          precoAnterior: highlightPreviousPrice(previousPrice, tractor.id, tractor.preco),
          chegouAgora: tractor.created_at >= newSince,
        }))}
        favoriteIds={favoriteRows.map((row) => row.tractor_id)}
        isAuthenticated={Boolean(session)}
        filterOptions={filterOptions}
        filtersOpenInitially={params.filters === "open"}
      />
    </Suspense>
  );
}
