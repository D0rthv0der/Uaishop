"use client";

import Link from "next/link";
import { Heart, MapPin, TrendingDown, Tractor } from "lucide-react";
import { toggleFavorite, acknowledgePriceDrop } from "@/app/actions/favorite";
import { isAuthRequiredMessage } from "@/lib/loginPath";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatBRL } from "@/lib/money";
import { ListingPhoto } from "@/components/ListingPhoto";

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

export default function FavoritosClient({ items }: { items: Item[] }) {
  const router = useRouter();
  const [list, setList] = useState(items);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  async function removeFavorite(tractorId: string) {
    setLoadingId(tractorId);
    setNotice("");
    try {
      const result = await toggleFavorite(tractorId);
      if (result?.success) {
        setList((prev) => prev.filter((i) => i.tractorId !== tractorId));
        setLoadingId(null);
        router.refresh();
        return;
      }
      if (isAuthRequiredMessage(result?.error)) {
        window.location.reload();
        return;
      }
      setNotice(result?.error || "Não foi possível remover este favorito.");
    } catch {
      setNotice("Não foi possível remover este favorito.");
    }
    setLoadingId(null);
  }

  async function ackDrop(favoriteId: string) {
    setLoadingId(favoriteId);
    setNotice("");
    try {
      const result = await acknowledgePriceDrop(favoriteId);
      if (result?.error) {
        setNotice(result.error);
        return;
      }
      setList((prev) =>
        prev.map((i) =>
          i.id === favoriteId
            ? { ...i, priceDropped: false, precoNoMomento: i.precoAtual }
            : i
        )
      );
      router.refresh();
    } catch {
      setNotice("Não foi possível marcar este aviso como visto.");
    } finally {
      setLoadingId(null);
    }
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
        <Heart className="w-16 h-16 text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-earth-900">
          Nenhum favorito ainda
        </h3>
        <p className="mt-2 text-earth-500 mb-6">
          Olhe os tratores à venda e salve os que te interessam.
        </p>
        <Link
          href="/tratores"
          className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-bold px-5 py-2.5 rounded-lg"
        >
          Ver catálogo
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {notice && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
          {notice}
        </div>
      )}
      {list.map((item) => {
        const busy = loadingId === item.id || loadingId === item.tractorId;
        return (
        <div
          key={item.id}
          className="bg-white rounded-xl border border-earth-200 shadow-sm overflow-hidden flex flex-col md:flex-row"
        >
          {item.tractor.is_active && (
            <div className="relative md:w-56 h-44 bg-earth-100 flex-shrink-0">
              {item.tractor.images[0] ? (
                <ListingPhoto
                  src={item.tractor.images[0].image_url}
                  alt={item.tractor.titulo}
                  mode="thumb"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-earth-400">
                  <Tractor className="w-10 h-10" />
                </div>
              )}
            </div>
          )}

          <div className="p-5 flex-grow flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                {item.tractor.is_active ? (
                  <>
                    <div className="text-xs font-bold uppercase tracking-wider text-earth-400">
                      {item.tractor.model.brand.nome}
                    </div>
                    <h3 className="text-xl font-bold text-earth-900">
                      {item.tractor.titulo}
                    </h3>
                  </>
                ) : (
                  <h3 className="text-xl font-bold text-earth-900">Anúncio indisponível</h3>
                )}
                {item.tractor.is_active && item.priceDropped && (
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-accent-100 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-accent-800">
                    <TrendingDown className="h-3.5 w-3.5" />
                    Preço reduziu
                  </span>
                )}
                {item.tractor.is_active && (
                  <div className="text-sm text-earth-500 flex items-center gap-1.5 mt-1">
                    <MapPin className="w-4 h-4" /> {item.tractor.cidade_estado}
                  </div>
                )}
              </div>
              {item.tractor.is_active && (
              <div className="text-right">
                <div className="text-2xl font-black text-primary-700">
                  {formatBRL(item.precoAtual)}
                </div>
                {item.tractor.is_active && item.priceDropped && (
                  <div className="text-xs text-earth-500 mt-1">
                    Antes: {formatBRL(item.precoNoMomento)}
                  </div>
                )}
              </div>
              )}
            </div>

            {item.tractor.is_active && item.priceDropped && (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3 bg-accent-50 border border-accent-200 text-accent-800 rounded-lg px-4 py-3">
                <div className="flex items-center gap-2 flex-grow">
                  <TrendingDown className="w-5 h-5" />
                  <span className="text-sm font-semibold">
                    Preço reduziu: agora custa {formatBRL(item.precoAtual)}. Você
                    economiza {formatBRL(item.precoNoMomento - item.precoAtual)}.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => ackDrop(item.id)}
                  className="text-sm font-bold underline"
                >
                  Marcar como visto
                </button>
              </div>
            )}

            {!item.tractor.is_active && (
              <p className="mt-3 text-sm text-earth-600">
                Este anúncio saiu do ar. Os dados e as fotos não ficam mais visíveis aqui.
              </p>
            )}

            <div className="mt-auto flex flex-col gap-2 pt-4 sm:flex-row sm:flex-wrap sm:gap-3">
              {item.tractor.is_active && (
                <>
                  <Link
                    href={`/anuncios/${item.tractorId}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary-700 px-4 py-2 text-sm font-bold text-white hover:bg-primary-800"
                  >
                    Ver anúncio
                  </Link>
                  <Link
                    href={`/comparar?ids=${item.tractorId}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-earth-300 bg-white px-4 py-2 text-sm font-semibold text-earth-700 hover:bg-earth-50"
                  >
                    Comparar
                  </Link>
                </>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => removeFavorite(item.tractorId)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
              >
                Remover
              </button>
            </div>
          </div>
        </div>
        );
      })}
    </div>
  );
}
