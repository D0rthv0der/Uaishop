"use client";

import Link from "next/link";
import { Heart, MapPin, TrendingDown, Tractor } from "lucide-react";
import { toggleFavorite, acknowledgePriceDrop } from "@/app/actions/favorite";
import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = {
  id: string;
  tractorId: string;
  precoNoMomento: number;
  precoAtual: number;
  priceDropped: boolean;
  tractor: {
    id: string;
    titulo: string;
    preco: number;
    cidade_estado: string;
    is_active: boolean;
    images: { image_url: string }[];
    model: {
      nome: string;
      potencia: number;
      brand: { nome: string };
    };
  };
};

const money = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n
  );

export default function FavoritosClient({ items }: { items: Item[] }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function removeFavorite(tractorId: string) {
    setLoadingId(tractorId);
    const result = await toggleFavorite(tractorId);
    if (result?.success) {
      setList((prev) => prev.filter((i) => i.tractorId !== tractorId));
    }
    setLoadingId(null);
    router.refresh();
  }

  async function ackDrop(favoriteId: string) {
    setLoadingId(favoriteId);
    await acknowledgePriceDrop(favoriteId);
    setList((prev) =>
      prev.map((i) =>
        i.id === favoriteId
          ? { ...i, priceDropped: false, precoNoMomento: i.precoAtual }
          : i
      )
    );
    setLoadingId(null);
    router.refresh();
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
        <Heart className="w-16 h-16 text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-earth-900">
          Nenhum favorito ainda
        </h3>
        <p className="mt-2 text-earth-500 mb-6">
          Explore o catálogo e salve tratores para acompanhar depois.
        </p>
        <Link
          href="/"
          className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-bold px-5 py-2.5 rounded-lg"
        >
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {list.map((item) => (
        <div
          key={item.id}
          className="bg-white rounded-xl border border-earth-200 shadow-sm overflow-hidden flex flex-col md:flex-row"
        >
          <div className="md:w-56 h-44 bg-earth-100 flex-shrink-0">
            {item.tractor.images[0] ? (
              <img
                src={item.tractor.images[0].image_url}
                alt={item.tractor.titulo}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-earth-400">
                <Tractor className="w-10 h-10" />
              </div>
            )}
          </div>

          <div className="p-5 flex-grow flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-earth-400">
                  {item.tractor.model.brand.nome}
                </div>
                <h3 className="text-xl font-bold text-earth-900">
                  {item.tractor.titulo}
                </h3>
                <div className="text-sm text-earth-500 flex items-center gap-1.5 mt-1">
                  <MapPin className="w-4 h-4" /> {item.tractor.cidade_estado}
                </div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-black text-primary-700">
                  {money(item.precoAtual)}
                </div>
                {item.priceDropped && (
                  <div className="text-xs text-earth-500 mt-1">
                    Antes: {money(item.precoNoMomento)}
                  </div>
                )}
              </div>
            </div>

            {item.priceDropped && (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 bg-accent-50 border border-accent-200 text-accent-800 rounded-lg px-4 py-3">
                <div className="flex items-center gap-2 flex-grow">
                  <TrendingDown className="w-5 h-5" />
                  <span className="text-sm font-semibold">
                    Queda de preço detectada! Economia de{" "}
                    {money(item.precoNoMomento - item.precoAtual)}.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={loadingId === item.id}
                  onClick={() => ackDrop(item.id)}
                  className="text-sm font-bold underline"
                >
                  Marcar como visto
                </button>
              </div>
            )}

            {!item.tractor.is_active && (
              <p className="mt-3 text-sm text-red-600 font-medium">
                Este anúncio não está mais ativo.
              </p>
            )}

            <div className="mt-auto pt-4 flex flex-wrap gap-3">
              <Link
                href={`/anuncios/${item.tractorId}`}
                className="bg-primary-700 hover:bg-primary-800 text-white font-bold px-4 py-2 rounded-lg text-sm"
              >
                Ver anúncio
              </Link>
              <Link
                href={`/comparar?ids=${item.tractorId}`}
                className="bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 font-semibold px-4 py-2 rounded-lg text-sm"
              >
                Comparar
              </Link>
              <button
                type="button"
                disabled={loadingId === item.tractorId}
                onClick={() => removeFavorite(item.tractorId)}
                className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 font-semibold px-4 py-2 rounded-lg text-sm"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
