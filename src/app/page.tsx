import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import CatalogClient from "./CatalogClient";
import type { Prisma } from "@prisma/client";
import { formatLocalizacao } from "@/lib/estados";

type SearchParams = {
  filters?: string;
  q?: string;
  ano?: string;
  potencia_min?: string;
  potencia_max?: string;
  tracao?: string;
  transmissao?: string;
  combustivel?: string;
  tipo_servico?: string;
  preco_min?: string;
  preco_max?: string;
  cultivo?: string;
};

function cultivoToServicoHint(cultivo?: string): string | undefined {
  if (!cultivo) return undefined;
  const map: Record<string, string> = {
    hortifruti: "Plantio",
    cafe: "Plantio",
    graos: "Colheita",
    pecuaria: "Pecuária",
    misto: "Geral",
  };
  return map[cultivo];
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const session = await getSession();

  if (params.filters === "open" && !session) {
    redirect("/auth/login");
  }

  const where: Prisma.TractorWhereInput = { is_active: true };
  const modelWhere: Prisma.ModelWhereInput = {};

  if (params.ano) {
    const ano = parseInt(params.ano, 10);
    if (!isNaN(ano)) modelWhere.ano = ano;
  }
  if (params.tracao) modelWhere.tracao = params.tracao;
  if (params.transmissao) modelWhere.transmissao = params.transmissao;
  if (params.combustivel) modelWhere.combustivel = params.combustivel;

  const potMin = params.potencia_min
    ? parseFloat(params.potencia_min)
    : undefined;
  const potMax = params.potencia_max
    ? parseFloat(params.potencia_max)
    : undefined;
  if (
    (potMin !== undefined && !isNaN(potMin)) ||
    (potMax !== undefined && !isNaN(potMax))
  ) {
    modelWhere.potencia = {};
    if (potMin !== undefined && !isNaN(potMin)) modelWhere.potencia.gte = potMin;
    if (potMax !== undefined && !isNaN(potMax)) modelWhere.potencia.lte = potMax;
  }

  if (Object.keys(modelWhere).length > 0) {
    where.model = modelWhere;
  }

  if (params.tipo_servico) {
    where.tipo_servico = {
      nome: { contains: params.tipo_servico, mode: "insensitive" },
    };
  } else {
    const hint = cultivoToServicoHint(params.cultivo);
    if (hint) {
      where.tipo_servico = {
        nome: { contains: hint, mode: "insensitive" },
      };
    }
  }

  const precoMin = params.preco_min ? parseFloat(params.preco_min) : undefined;
  const precoMax = params.preco_max ? parseFloat(params.preco_max) : undefined;
  if (
    (precoMin !== undefined && !isNaN(precoMin)) ||
    (precoMax !== undefined && !isNaN(precoMax))
  ) {
    where.preco = {};
    if (precoMin !== undefined && !isNaN(precoMin)) where.preco.gte = precoMin;
    if (precoMax !== undefined && !isNaN(precoMax)) where.preco.lte = precoMax;
  }

  if (params.q?.trim()) {
    const q = params.q.trim();
    where.OR = [
      { titulo: { contains: q, mode: "insensitive" } },
      { descricao: { contains: q, mode: "insensitive" } },
      { cidade: { nome: { contains: q, mode: "insensitive" } } },
      { cidade: { estado: { uf: { contains: q, mode: "insensitive" } } } },
      { tipo_servico: { nome: { contains: q, mode: "insensitive" } } },
      { model: { nome: { contains: q, mode: "insensitive" } } },
      { model: { brand: { nome: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const tractors = await prisma.tractor.findMany({
    where,
    include: {
      model: { include: { brand: true } },
      cidade: { include: { estado: true } },
      tipo_servico: true,
      images: { take: 1 },
      user: { select: { nome: true } },
    },
    orderBy: { created_at: "desc" },
  });

  let favoriteIds: string[] = [];
  let catalogUser: { nome: string; foto_perfil?: string | null } | null = null;
  if (session) {
    const [favorites, dbUser] = await Promise.all([
      prisma.favorite.findMany({
        where: { user_id: session.userId },
        select: { tractor_id: true },
      }),
      prisma.user.findUnique({
        where: { id: session.userId },
        select: { nome: true, foto_perfil: true },
      }),
    ]);
    favoriteIds = favorites.map((f) => f.tractor_id);
    if (dbUser) {
      catalogUser = { nome: dbUser.nome, foto_perfil: dbUser.foto_perfil };
    }
  }

  const models = await prisma.model.findMany({
    where: { is_active: true },
    select: {
      tracao: true,
      transmissao: true,
      combustivel: true,
    },
  });
  const servicos = await prisma.tipoServico.findMany({
    orderBy: { nome: "asc" },
    select: { nome: true },
  });

  const filterOptions = {
    tracoes: [...new Set(models.map((m) => m.tracao))].sort(),
    transmissoes: [...new Set(models.map((m) => m.transmissao))].sort(),
    combustiveis: [...new Set(models.map((m) => m.combustivel))].sort(),
    servicos: servicos.map((s) => s.nome),
  };

  const catalogTractors = tractors.map((t) => ({
    ...t,
    cidade_estado: formatLocalizacao(t.cidade),
    tipo_servico: t.tipo_servico.nome,
  }));

  return (
    <Suspense fallback={<div className="p-8">Carregando catálogo...</div>}>
      <CatalogClient
        tractors={catalogTractors}
        favoriteIds={favoriteIds}
        isAuthenticated={!!session}
        user={catalogUser}
        filterOptions={filterOptions}
        filtersOpenInitially={params.filters === "open"}
      />
    </Suspense>
  );
}
