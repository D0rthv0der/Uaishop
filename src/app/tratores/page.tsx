import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatLocalizacao } from "@/lib/estados";
import {
  buildTractorWhere,
  catalogSearchText,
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
  } else {
    const busca = catalogSearchText(params.q);
    if (busca) items.push({ label: busca });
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

  const CATALOG_TAKE = 60;

  const [tractors, total, favoriteRows, tracoes, transmissoes, combustiveis, servicos, marcas] =
    await Promise.all([
      prisma.tractor.findMany({
        where,
        include: tractorCardInclude,
        orderBy: tractorOrderBy(params.ordem),
        take: CATALOG_TAKE,
      }),
      prisma.tractor.count({ where }),
      session
        ? prisma.favorite.findMany({
            where: { user_id: session.userId },
            select: { tractor_id: true },
          })
        : Promise.resolve([]),
      prisma.model.findMany({
        where: { is_active: true },
        distinct: ["tracao"],
        select: { tracao: true },
        orderBy: { tracao: "asc" },
      }),
      prisma.model.findMany({
        where: { is_active: true },
        distinct: ["transmissao"],
        select: { transmissao: true },
        orderBy: { transmissao: "asc" },
      }),
      prisma.model.findMany({
        where: { is_active: true },
        distinct: ["combustivel"],
        select: { combustivel: true },
        orderBy: { combustivel: "asc" },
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
    ]);

  const listingIds = tractors.map((tractor) => tractor.id);
  const priceDrops =
    listingIds.length === 0
      ? []
      : await prisma.notification.findMany({
          where: { tipo: "queda_preco", tractor_id: { in: listingIds } },
          orderBy: { created_at: "desc" },
          take: Math.max(listingIds.length * 3, 30),
          select: {
            tractor_id: true,
            preco_anterior: true,
            preco_novo: true,
          },
        });

  const previousPrice = mapPreviousPrices(priceDrops);

  const filterOptions = {
    marcas: sortHomeBrands(marcas).map((marca) => ({
      nome: marca.nome,
      logo_url: marca.logo_url,
    })),
    tracoes: tracoes.map((model) => model.tracao).filter(Boolean),
    transmissoes: transmissoes.map((model) => model.transmissao).filter(Boolean),
    combustiveis: combustiveis.map((model) => model.combustivel).filter(Boolean),
    servicos: sortTipoServicos(servicos).map((servico) => servico.nome),
  };

  return (
    <Suspense fallback={<div className="p-8">Carregando tratores...</div>}>
      <div className="mx-auto w-full max-w-7xl px-4 pt-3 sm:px-6 sm:pt-6">
        <Breadcrumb items={listingCrumbs(params)} />
      </div>
      <CatalogClient
        tractors={tractors.map((tractor) => ({
          id: tractor.id,
          titulo: tractor.titulo,
          preco: tractor.preco,
          precoAnterior: highlightPreviousPrice(
            previousPrice,
            tractor.id,
            tractor.preco,
            tractor.preco_anterior
          ),
          chegouAgora: tractor.created_at >= newSince,
          horas_uso: tractor.horas_uso,
          ano_fabricacao: tractor.ano_fabricacao,
          cidade_estado: formatLocalizacao(tractor.cidade),
          images: tractor.images.map((image) => ({ image_url: image.image_url })),
          model: {
            nome: tractor.model.nome,
            potencia: tractor.model.potencia,
            ano: tractor.model.ano,
            brand: { nome: tractor.model.brand.nome },
          },
        }))}
        favoriteIds={favoriteRows.map((row) => row.tractor_id)}
        isAuthenticated={Boolean(session)}
        filterOptions={filterOptions}
        filtersOpenInitially={params.filters === "open"}
        hiddenCount={Math.max(0, total - tractors.length)}
      />
    </Suspense>
  );
}
