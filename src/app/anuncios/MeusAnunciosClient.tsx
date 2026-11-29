"use client";

import Link from "next/link";
import { Megaphone, MapPin } from "lucide-react";
import { toggleTractorActive } from "@/app/actions/tractor";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatBRL } from "@/lib/money";
import { ListingPhoto } from "@/components/ListingPhoto";

type TractorItem = {
  id: string;
  titulo: string;
  preco: number;
  cidade_estado: string;
  is_active: boolean;
  images: { image_url: string }[];
  model: { nome: string; brand: { nome: string } };
  _count: { favorites: number };
};

export default function MeusAnunciosClient({
  tractors,
}: {
  tractors: TractorItem[];
}) {
  const router = useRouter();
  const [list, setList] = useState(tractors);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  async function handleToggle(id: string) {
    setLoadingId(id);
    try {
      const result = await toggleTractorActive(id);
      if (result?.success) {
        setList((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, is_active: !!result.is_active } : t
          )
        );
        router.refresh();
      } else if (result?.error) {
        alert(result.error);
      }
    } catch {
      alert("Não foi possível alterar este anúncio.");
    } finally {
      setLoadingId(null);
    }
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
        <Megaphone className="w-16 h-16 text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-earth-900">
          Você ainda não anunciou nenhum trator
        </h3>
        <p className="mt-2 text-earth-500 mb-6">
          Anuncie um trator para começar a vender.
        </p>
        <Link
          href="/anuncios/novo"
          className="inline-block bg-primary-700 hover:bg-primary-800 text-white font-bold px-5 py-2.5 rounded-lg"
        >
          Publicar anúncio
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      {list.map((t) => (
        <div
          key={t.id}
          className="bg-white rounded-xl border border-earth-200 shadow-sm p-4 flex flex-col md:flex-row gap-4"
        >
          <div className="relative md:w-48 h-36 bg-earth-100 rounded-lg overflow-hidden flex-shrink-0">
            {t.images[0] ? (
              <ListingPhoto
                src={t.images[0].image_url}
                alt={t.titulo}
                mode="thumb"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-earth-400 text-sm">
                Sem imagem
              </div>
            )}
          </div>

          <div className="flex-grow">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`text-xs font-bold px-2 py-1 rounded ${
                  t.is_active
                    ? "bg-primary-50 text-primary-800"
                    : "bg-earth-100 text-earth-600"
                }`}
              >
                {t.is_active ? "Ativo" : "Inativo"}
              </span>
              <span className="text-xs text-earth-500">
                {t._count.favorites} favorito(s)
              </span>
            </div>
            <h3 className="text-xl font-bold text-earth-900">{t.titulo}</h3>
            <p className="text-sm text-earth-500">
              {t.model.brand.nome} {t.model.nome}
            </p>
            <div className="text-sm text-earth-500 flex items-center gap-1.5 mt-1">
              <MapPin className="w-4 h-4" /> {t.cidade_estado}
            </div>
            <div className="text-xl font-black text-primary-700 mt-2">
              {formatBRL(t.preco)}
            </div>
          </div>

          <div className="flex md:flex-col gap-2 md:min-w-[140px]">
            <Link
              href={`/anuncios/${t.id}`}
              className="flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary-50 px-3 py-2 text-center text-sm font-semibold text-primary-800 hover:bg-primary-100 md:flex-none"
            >
              Ver
            </Link>
            <Link
              href={`/anuncios/${t.id}/editar`}
              className="flex min-h-11 flex-1 items-center justify-center rounded-lg border border-earth-300 bg-white px-3 py-2 text-center text-sm font-semibold text-earth-700 hover:bg-earth-50 md:flex-none"
            >
              Editar
            </Link>
            <button
              type="button"
              disabled={loadingId === t.id}
              onClick={() => handleToggle(t.id)}
              className={
                t.is_active
                  ? "min-h-11 flex-1 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 md:flex-none"
                  : "min-h-11 flex-1 rounded-lg border border-earth-300 bg-white px-3 py-2 text-sm font-semibold text-earth-700 hover:bg-earth-50 md:flex-none"
              }
            >
              {t.is_active ? "Desativar" : "Ativar"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
