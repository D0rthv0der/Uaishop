import { prisma } from "@/lib/prisma";
import ModelosClient from "./ModelosClient";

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

  return <ModelosClient marcas={marcas} modelos={modelos} paises={paises} />;
}
