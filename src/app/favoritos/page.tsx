import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import FavoritosClient from "./FavoritosClient";
import { formatLocalizacao } from "@/lib/estados";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";
import { loginPath } from "@/lib/loginPath";

export default async function FavoritosPage() {
  const session = await getSession();
  if (!session) redirect(loginPath("/favoritos"));

  const favorites = await prisma.favorite.findMany({
    where: { user_id: session.userId },
    include: {
      tractor: {
        include: {
          model: { include: { brand: true } },
          images: listingCoverImages,
          cidade: { include: { estado: true } },
          user: { select: { is_active: true } },
        },
      },
    },
    orderBy: { created_at: "desc" },
    take: 100,
  });

  const items = favorites.map((f) => {
    const ativo =
      f.tractor.is_active &&
      f.tractor.user.is_active &&
      f.tractor.model.is_active &&
      f.tractor.model.brand.is_active;
    return {
      id: f.id,
      tractorId: f.tractor_id,
      precoNoMomento: ativo ? f.preco_no_momento : 0,
      precoAtual: ativo ? f.tractor.preco : 0,
      priceDropped: ativo && f.tractor.preco < f.preco_no_momento,
      tractor: {
        id: f.tractor.id,
        titulo: ativo ? f.tractor.titulo : "",
        preco: ativo ? f.tractor.preco : 0,
        cidade_estado: ativo ? formatLocalizacao(f.tractor.cidade) : "",
        is_active: ativo,
        images: ativo ? f.tractor.images : [],
        model: ativo
          ? f.tractor.model
          : { nome: "", potencia: 0, brand: { nome: "" } },
      },
    };
  });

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
