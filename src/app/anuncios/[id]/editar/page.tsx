import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import EditTractorForm from "./EditTractorForm";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { sortHomeBrands } from "@/lib/brandLogo";
import { sortTipoServicos } from "@/lib/operationTypes";
import { loginPath } from "@/lib/loginPath";

export default async function EditarAnuncioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect(loginPath(`/anuncios/${id}/editar`));

  const tractor = await prisma.tractor.findUnique({
    where: { id },
    include: {
      model: { include: { brand: true } },
      cidade: true,
      videos: true,
    },
  });

  if (!tractor || tractor.user_id !== session.userId) {
    notFound();
  }

  const [marcas, modelos, tiposServico, estados] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
    }),
    prisma.model.findMany({
      where: { brand_id: tractor.model.brand_id, is_active: true },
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
          { href: `/anuncios/${tractor.id}`, label: tractor.titulo },
          { label: "Editar" },
        ]}
      />
      <PageHeader
        title="Editar anúncio"
        description="Atualize os dados do trator. Se o preço cair, quem salvou o anúncio recebe um aviso."
      />
      <PageCard>
        <EditTractorForm
          tractor={tractor}
          marcas={sortHomeBrands(marcas)}
          modelosIniciais={modelos}
          brandIdInicial={tractor.model.brand_id}
          tiposServico={sortTipoServicos(tiposServico)}
          estados={estados}
        />
      </PageCard>
    </PageShell>
  );
}
