import { prisma } from "@/lib/prisma";
import DecisionClient from "./DecisionClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";
import { DECISION_TRACTOR_LIMIT, publicListingWhere } from "@/lib/catalogQuery";
import { loginPath } from "@/lib/loginPath";

export default async function ApoioDecisaoPage() {
  const session = await getSession();
  if (!session) redirect(loginPath("/apoio-decisao"));
  const [tractors, total] = await Promise.all([
    prisma.tractor.findMany({
    where: publicListingWhere,
    select: {
      id: true,
      titulo: true,
      preco: true,
      tipo_servico: { select: { nome: true } },
      images: listingCoverImages,
      model: {
        select: {
          potencia: true,
          tracao: true,
          brand: { select: { nome: true } },
        },
      },
    },
    orderBy: { created_at: "desc" },
    take: DECISION_TRACTOR_LIMIT,
  }),
    prisma.tractor.count({ where: publicListingWhere }),
  ]);
  const catalogLimited = total > tractors.length;

  return (
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Qual trator comprar" }]} />
      <PageHeader
        title="Qual trator comprar"
        description="Responda 5 perguntas sobre a sua fazenda. No fim, mostramos os tratores que mais combinam."
      />
      <DecisionClient
        tractors={tractors.map((t) => ({
          id: t.id,
          titulo: t.titulo,
          preco: t.preco,
          tipo_servico: t.tipo_servico.nome,
          images: t.images.map((image) => ({ image_url: image.image_url })),
          model: {
            potencia: t.model.potencia,
            tracao: t.model.tracao,
            brand: { nome: t.model.brand.nome },
          },
        }))}
        catalogLimited={catalogLimited}
      />
    </PageShell>
  );
}
