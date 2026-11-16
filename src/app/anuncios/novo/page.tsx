import { prisma } from "@/lib/prisma";
import TractorForm from "./TractorForm";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { sortHomeBrands } from "@/lib/brandLogo";
import { sortTipoServicos } from "@/lib/operationTypes";
import { loginPath } from "@/lib/loginPath";

export default async function NovoAnuncioPage() {
  const session = await getSession();

  if (!session) {
    redirect(loginPath("/anuncios/novo"));
  }

  const [marcas, tiposServico, estados] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
    }),
    prisma.tipoServico.findMany(),
    prisma.estado.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <PageShell narrow>
      <Breadcrumb
        items={[
          { href: "/", label: "Início" },
          { href: "/anuncios", label: "Meus tratores" },
          { label: "Anunciar" },
        ]}
      />
      <PageHeader
        title="Anunciar trator"
        description="Preencha os dados do trator. Quanto mais claro, mais fácil outro produtor achar o que precisa."
      />
      <PageCard>
        <TractorForm
          marcas={sortHomeBrands(marcas)}
          tiposServico={sortTipoServicos(tiposServico)}
          estados={estados}
        />
      </PageCard>
    </PageShell>
  );
}
