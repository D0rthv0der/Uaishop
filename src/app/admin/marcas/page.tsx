import { prisma } from "@/lib/prisma";
import MarcasClient from "./MarcasClient";

export default async function AdminMarcasPage() {
  const [marcas, paises] = await Promise.all([
    prisma.brand.findMany({
      include: { paises: { include: { pais: true } } },
      orderBy: { nome: "asc" },
    }),
    prisma.pais.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return <MarcasClient marcas={marcas} paises={paises} />;
}
