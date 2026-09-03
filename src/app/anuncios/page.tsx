import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import MeusAnunciosClient from "./MeusAnunciosClient";
import { formatLocalizacao } from "@/lib/estados";

export default async function MeusAnunciosPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const tractors = await prisma.tractor.findMany({
    where: { user_id: session.userId },
    include: {
      model: { include: { brand: true } },
      cidade: { include: { estado: true } },
      images: { take: 1 },
      _count: { select: { favorites: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-earth-900">
            Meus Anúncios
          </h1>
          <p className="text-earth-500 mt-1">
            Gerencie, edite ou desative seus tratores publicados.
          </p>
        </div>
        <Link
          href="/anuncios/novo"
          className="bg-primary-800 hover:bg-primary-900 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm text-center"
        >
          Novo anúncio
        </Link>
      </div>

      <MeusAnunciosClient
        tractors={tractors.map((t) => ({
          ...t,
          cidade_estado: formatLocalizacao(t.cidade),
        }))}
      />
    </div>
  );
}
