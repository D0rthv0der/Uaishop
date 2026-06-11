import { prisma } from "@/lib/prisma";
import MarcasClient from "./MarcasClient";

export default async function AdminMarcasPage() {
  const marcas = await prisma.brand.findMany({
    orderBy: { nome: "asc" },
  });

  return <MarcasClient marcas={marcas} />;
}
