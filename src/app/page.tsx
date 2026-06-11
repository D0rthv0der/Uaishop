import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Search, Tractor, Heart, MapPin, Zap, Clock, Settings, ChevronDown } from "lucide-react";

import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function Home({ searchParams }: { searchParams: Promise<{ filters?: string }> }) {
  const resolvedSearchParams = await searchParams;
  if (resolvedSearchParams.filters === "open") {
    const session = await getSession();
    if (!session) redirect("/auth/login");
  }

  const tractors = await prisma.tractor.findMany({
    where: { is_active: true },
    include: {
      model: { include: { brand: true } },
      images: { take: 1 },
      user: { select: { nome: true } },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-earth-900">Catálogo de Tratores</h1>
          <p className="text-earth-500 mt-1">Encontre o maquinário ideal para sua safra.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative flex-grow sm:w-80">
            <input
              type="text"
              placeholder="Buscar modelos, marcas ou especificações..."
              className="w-full pl-4 pr-10 py-2.5 border border-earth-200 rounded-lg shadow-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm bg-white text-earth-900"
            />
            <Search className="absolute right-3 top-2.5 w-5 h-5 text-earth-400" />
          </div>
          <Link
            href="/anuncios/novo"
            className="bg-primary-800 hover:bg-primary-900 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition-colors whitespace-nowrap text-center"
          >
            Publicar anúncio
          </Link>
        </div>
      </div>

      {tractors.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
          <Tractor className="w-16 h-16 text-earth-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-earth-900">Nenhum trator encontrado.</h3>
          <p className="mt-2 text-earth-500">Seja o primeiro a publicar um anúncio no UaiShop!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {tractors.map((tractor, index) => (
            <div
              key={tractor.id}
              className="bg-white rounded-xl shadow-sm border border-earth-200 overflow-hidden flex flex-col hover:shadow-md transition-all group"
            >
              <div className="h-56 bg-earth-100 relative overflow-hidden">
                {tractor.images.length > 0 ? (
                  <img
                    src={tractor.images[0].image_url}
                    alt={tractor.titulo}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full text-earth-400 font-medium bg-earth-100">
                    Sem imagem
                  </div>
                )}
                
                {/* Labels */}
                <div className="absolute top-3 left-3 flex gap-2">
                  {index === 0 && (
                    <span className="bg-primary-500 text-white px-2.5 py-1 text-xs font-bold rounded-md shadow-sm">
                      Destaque
                    </span>
                  )}
                  {index === 1 && (
                    <span className="bg-accent-500 text-white px-2.5 py-1 text-xs font-bold rounded-md shadow-sm">
                      Oportunidade
                    </span>
                  )}
                </div>

                {/* Favorite Button */}
                <button className="absolute top-3 right-3 bg-white/90 hover:bg-white text-earth-400 hover:text-red-500 w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors">
                  <Heart className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 flex-grow flex flex-col">
                <div className="flex justify-between items-start mb-1">
                  <h3 className="text-xl font-bold text-earth-900 line-clamp-2 leading-tight">
                    {tractor.model.brand.nome} {tractor.model.nome}
                  </h3>
                </div>
                <div className="text-sm text-earth-500 flex items-center gap-1.5 mb-4">
                  <MapPin className="w-4 h-4 text-earth-400" /> {tractor.cidade_estado}
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm text-earth-600 mb-6 flex-grow">
                  <div>
                    <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">Potência</div>
                    <div className="flex items-center gap-1.5 font-medium text-earth-800">
                      <Zap className="w-4 h-4 text-earth-400" /> {tractor.model.potencia} cv
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">Uso</div>
                    <div className="flex items-center gap-1.5 font-medium text-earth-800">
                      <Clock className="w-4 h-4 text-earth-400" /> {tractor.horas_uso === 0 ? "Novo" : `${tractor.horas_uso} h`}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">Tração</div>
                    <div className="flex items-center gap-1.5 font-medium text-earth-800">
                      <Settings className="w-4 h-4 text-earth-400" /> {tractor.model.tracao}
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-end pt-4 border-t border-earth-100">
                  <div>
                    <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">Preço</div>
                    <div className="text-2xl font-black text-primary-700 leading-none">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
                    </div>
                  </div>
                  <Link
                    href={`/anuncios/${tractor.id}`}
                    className="text-sm font-bold text-primary-700 hover:text-primary-800 bg-primary-50 hover:bg-primary-100 px-4 py-2 rounded-lg transition-colors"
                  >
                    Ver Mais
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tractors.length > 0 && (
        <div className="mt-8 flex justify-center">
          <button className="bg-white border border-earth-200 text-earth-700 hover:bg-earth-50 font-semibold py-2.5 px-6 rounded-full shadow-sm transition-colors text-sm flex items-center gap-2">
            Ver mais tratores <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
