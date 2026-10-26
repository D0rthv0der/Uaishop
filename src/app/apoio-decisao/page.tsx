import { prisma } from "@/lib/prisma";
import DecisionClient from "./DecisionClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";
import { publicListingWhere } from "@/lib/catalogQuery";

export default async function ApoioDecisaoPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  const tractors = await prisma.tractor.findMany({
    where: publicListingWhere,
    include: {
      model: { include: { brand: true } },
      tipo_servico: true,
      images: listingCoverImages,
    },
  });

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
      />
    </PageShell>
  );
}
