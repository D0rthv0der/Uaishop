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

  const [marcasAtivas, modelosAtivos, tiposServico, estados] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
      select: { id: true, nome: true, is_active: true },
    }),
    prisma.model.findMany({
      where: { brand_id: tractor.model.brand_id, is_active: true },
      orderBy: { nome: "asc" },
      select: {
        id: true,
        nome: true,
        ano: true,
        potencia: true,
        tracao: true,
        transmissao: true,
        combustivel: true,
        is_active: true,
      },
    }),
    prisma.tipoServico.findMany(),
    prisma.estado.findMany({ orderBy: { nome: "asc" } }),
  ]);

  const marcas = tractor.model.brand.is_active
    ? marcasAtivas
    : [
        ...marcasAtivas,
        {
          id: tractor.model.brand.id,
          nome: tractor.model.brand.nome,
          is_active: false,
        },
      ];
  const modeloAtual = {
    id: tractor.model.id,
    nome: tractor.model.nome,
    ano: tractor.model.ano,
    potencia: tractor.model.potencia,
    tracao: tractor.model.tracao,
    transmissao: tractor.model.transmissao,
    combustivel: tractor.model.combustivel,
    is_active: tractor.model.is_active,
  };
  const modelos = modelosAtivos.some((item) => item.id === modeloAtual.id)
    ? modelosAtivos
    : [modeloAtual, ...modelosAtivos];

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
          modeloAtual={modeloAtual}
          brandIdInicial={tractor.model.brand_id}
          marcaAtualInativa={!tractor.model.brand.is_active}
          tiposServico={sortTipoServicos(tiposServico)}
          estados={estados}
        />
      </PageCard>
    </PageShell>
  );
}
