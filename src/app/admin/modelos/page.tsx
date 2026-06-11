import { prisma } from "@/lib/prisma";
import ModelosClient from "./ModelosClient";

export default async function AdminModelosPage() {
  const marcas = await prisma.brand.findMany({
    where: { is_active: true },
    orderBy: { nome: "asc" },
  });

  const modelos = await prisma.model.findMany({
    include: { brand: true },
    orderBy: [{ brand: { nome: "asc" } }, { nome: "asc" }],
  });

  return <ModelosClient marcas={marcas} modelos={modelos} />;
}
