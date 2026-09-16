import { prisma } from "@/lib/prisma";
import DecisionClient from "./DecisionClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";

export default async function ApoioDecisaoPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  const tractors = await prisma.tractor.findMany({
    where: { is_active: true },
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
          ...t,
          tipo_servico: t.tipo_servico.nome,
        }))}
      />
    </PageShell>
  );
}
