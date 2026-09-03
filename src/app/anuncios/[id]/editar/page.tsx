import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import EditTractorForm from "./EditTractorForm";

export default async function EditarAnuncioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  if (!session) redirect("/auth/login");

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
    prisma.tipoServico.findMany({ orderBy: { nome: "asc" } }),
    prisma.estado.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white p-4 sm:p-8 rounded-lg shadow-md border border-earth-200">
        <h1 className="text-2xl sm:text-3xl font-bold text-earth-900 mb-2">Editar Anúncio</h1>
        <p className="text-earth-600 mb-8">
          Atualize as informações do seu trator. Se o preço cair, favoritos serão notificados.
        </p>
        <EditTractorForm
          tractor={tractor}
          marcas={marcas}
          modelosIniciais={modelos}
          brandIdInicial={tractor.model.brand_id}
          tiposServico={tiposServico}
          estados={estados}
        />
      </div>
    </div>
  );
}
