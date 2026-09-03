import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import FavoritosClient from "./FavoritosClient";
import { formatLocalizacao } from "@/lib/estados";

export default async function FavoritosPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const favorites = await prisma.favorite.findMany({
    where: { user_id: session.userId },
    include: {
      tractor: {
        include: {
          model: { include: { brand: true } },
          images: { take: 1 },
          cidade: { include: { estado: true } },
        },
      },
    },
    orderBy: { created_at: "desc" },
  });

  const items = favorites.map((f) => ({
    id: f.id,
    tractorId: f.tractor_id,
    precoNoMomento: f.preco_no_momento,
    precoAtual: f.tractor.preco,
    priceDropped: f.tractor.preco < f.preco_no_momento,
    tractor: {
      id: f.tractor.id,
      titulo: f.tractor.titulo,
      preco: f.tractor.preco,
      cidade_estado: formatLocalizacao(f.tractor.cidade),
      is_active: f.tractor.is_active,
      images: f.tractor.images,
      model: f.tractor.model,
    },
  }));

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-earth-900">Meus Favoritos</h1>
        <p className="text-earth-500 mt-1">
          Acompanhe os tratores de interesse e alertas de variação de preço.
        </p>
      </div>
      <FavoritosClient items={items} />
    </div>
  );
}
