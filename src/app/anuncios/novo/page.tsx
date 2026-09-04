import { prisma } from "@/lib/prisma";
import TractorForm from "./TractorForm";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";

export default async function NovoAnuncioPage() {
  const session = await getSession();

  if (!session) {
    redirect("/auth/register");
  }

  const [marcas, tiposServico, estados] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
    }),
    prisma.tipoServico.findMany({ orderBy: { nome: "asc" } }),
    prisma.estado.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <PageShell narrow>
      <PageHeader
        title="Anunciar trator"
        description="Preencha os dados do trator. Quanto mais claro, mais fácil outro produtor achar o que precisa."
      />
      <PageCard>
        <TractorForm
          marcas={marcas}
          tiposServico={tiposServico}
          estados={estados}
        />
      </PageCard>
    </PageShell>
  );
}
