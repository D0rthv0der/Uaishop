import { prisma } from "@/lib/prisma";
import ModelosClient from "./ModelosClient";
import { PageHeader } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";

export default async function AdminModelosPage() {
  const [marcas, modelos, paises] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
    }),
    prisma.model.findMany({
      include: { brand: true, pais: true },
      orderBy: [{ brand: { nome: "asc" } }, { nome: "asc" }],
    }),
    prisma.pais.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Breadcrumb
        items={[{ href: "/admin/marcas", label: "Marcas" }, { label: "Modelos" }]}
      />
      <PageHeader
        title="Modelos"
        description="Cadastre, edite e desative os modelos de cada marca."
      />
      <ModelosClient marcas={marcas} modelos={modelos} paises={paises} />
    </div>
  );
}
