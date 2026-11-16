import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import MeusAnunciosClient from "./MeusAnunciosClient";
import { formatLocalizacao } from "@/lib/estados";
import { PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { listingCoverImages } from "@/lib/listingMedia";
import { loginPath } from "@/lib/loginPath";

export default async function MeusAnunciosPage() {
  const session = await getSession();
  if (!session) redirect(loginPath("/anuncios"));

  const tractors = await prisma.tractor.findMany({
    where: { user_id: session.userId },
    include: {
      model: { include: { brand: true } },
      cidade: { include: { estado: true } },
      images: listingCoverImages,
      _count: { select: { favorites: true } },
    },
    orderBy: { created_at: "desc" },
    take: 100,
  });

  return (
    <PageShell>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Meus tratores" }]} />
      <PageHeader
        title="Meus tratores"
        description="Veja, edite ou pause os tratores que você anunciou."
        actions={
          <Link
            href="/anuncios/novo"
            className="bg-primary-800 hover:bg-primary-900 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm text-center"
          >
            Anunciar trator
          </Link>
        }
      />
      <MeusAnunciosClient
        tractors={tractors.map((t) => ({
          ...t,
          cidade_estado: formatLocalizacao(t.cidade),
        }))}
      />
    </PageShell>
  );
}
