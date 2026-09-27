import { prisma } from "@/lib/prisma";
import MarcasClient from "./MarcasClient";
import { PageHeader } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";

export default async function AdminMarcasPage() {
  const [marcas, paises] = await Promise.all([
    prisma.brand.findMany({
      include: { paises: { include: { pais: true } } },
      orderBy: { nome: "asc" },
    }),
    prisma.pais.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Breadcrumb items={[{ label: "Marcas" }]} />
      <PageHeader
        title="Marcas"
        description="Cadastre, edite a imagem e desative as marcas usadas nos anúncios."
      />
      <MarcasClient marcas={marcas} paises={paises} />
    </div>
  );
}
