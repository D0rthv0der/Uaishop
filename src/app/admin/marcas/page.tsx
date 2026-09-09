import { prisma } from "@/lib/prisma";
import MarcasClient from "./MarcasClient";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import Link from "next/link";

export default async function AdminMarcasPage() {
  const [marcas, paises] = await Promise.all([
    prisma.brand.findMany({
      include: { paises: { include: { pais: true } } },
      orderBy: { nome: "asc" },
    }),
    prisma.pais.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Marcas" }]} />
      <PageHeader
        title="Marcas"
        description="Cadastre as marcas dos tratores anunciados no UaiShop."
        actions={
          <Link
            href="/admin/modelos"
            className="inline-flex min-h-11 items-center justify-center rounded-lg border border-earth-300 bg-white px-5 py-2.5 text-center text-sm font-bold text-earth-700 hover:bg-earth-50"
          >
            Ver modelos
          </Link>
        }
      />
      <MarcasClient marcas={marcas} paises={paises} />
    </PageShell>
  );
}
