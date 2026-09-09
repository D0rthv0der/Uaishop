import { prisma } from "@/lib/prisma";
import ModelosClient from "./ModelosClient";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import Link from "next/link";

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
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Modelos" }]} />
      <PageHeader
        title="Modelos"
        description="Cadastre os modelos de cada marca."
        actions={
          <Link
            href="/admin/marcas"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-earth-300 bg-white px-5 py-2.5 text-center text-sm font-bold text-earth-700 hover:bg-earth-50"
          >
            Ver marcas
          </Link>
        }
      />
      <ModelosClient marcas={marcas} modelos={modelos} paises={paises} />
    </PageShell>
  );
}
