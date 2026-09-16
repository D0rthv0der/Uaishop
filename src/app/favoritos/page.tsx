import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import FavoritosClient from "./FavoritosClient";
import { formatLocalizacao } from "@/lib/estados";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";

export default async function FavoritosPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const favorites = await prisma.favorite.findMany({
    where: { user_id: session.userId },
    include: {
      tractor: {
        include: {
          model: { include: { brand: true } },
          images: listingCoverImages,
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
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Favoritos" }]} />
      <PageHeader
        title="Favoritos"
        description="Tratores que você salvou. Se o preço cair, o item aparece como preço reduziu."
      />
      <FavoritosClient items={items} />
    </PageShell>
  );
}
