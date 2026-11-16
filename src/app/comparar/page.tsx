import { prisma } from "@/lib/prisma";
import ComparatorClient from "./ComparatorClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";
import { DECISION_TRACTOR_LIMIT, publicListingWhere } from "@/lib/catalogQuery";
import type { CompareTractor } from "@/lib/compareTractors";
import { loginPath } from "@/lib/loginPath";

export default async function CompararPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect(loginPath("/comparar"));

  const params = await searchParams;

  const [tractors, favorites] = await Promise.all([
    prisma.tractor.findMany({
      where: publicListingWhere,
      select: {
        id: true,
        titulo: true,
        preco: true,
        horas_uso: true,
        tipo_servico: { select: { nome: true } },
        images: listingCoverImages,
        model: {
          select: {
            nome: true,
            potencia: true,
            tracao: true,
            transmissao: true,
            combustivel: true,
            brand: { select: { nome: true } },
          },
        },
      },
      orderBy: { created_at: "desc" },
      take: DECISION_TRACTOR_LIMIT,
    }),
    prisma.favorite.findMany({
      where: { user_id: session.userId },
      select: { tractor_id: true },
    }),
  ]);
  const favoriteIds = favorites.map((f) => f.tractor_id);

  const initialIds = (params.ids || "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Comparar" }]} />
      <PageHeader
        title="Comparar tratores"
        description="Escolha até 3 tratores e veja lado a lado qual serve melhor na sua fazenda."
      />
      <ComparatorClient
        tractors={tractors.map(
          (t): CompareTractor => ({
            id: t.id,
            titulo: t.titulo,
            preco: t.preco,
            horas_uso: t.horas_uso,
            tipo_servico: t.tipo_servico.nome,
            images: t.images.map((image) => ({ image_url: image.image_url })),
            model: {
              nome: t.model.nome,
              potencia: t.model.potencia,
              tracao: t.model.tracao,
              transmissao: t.model.transmissao,
              combustivel: t.model.combustivel,
              brand: { nome: t.model.brand.nome },
            },
          })
        )}
        favoriteIds={favoriteIds}
        initialSelectedIds={initialIds}
      />
    </PageShell>
  );
}
