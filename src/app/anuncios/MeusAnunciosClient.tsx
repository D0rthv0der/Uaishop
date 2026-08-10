"use client";

import Link from "next/link";
import { Megaphone, MapPin } from "lucide-react";
import { toggleTractorActive, deleteTractor } from "@/app/actions/tractor";
import { useRouter } from "next/navigation";
import { useState } from "react";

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
    const result = await toggleTractorActive(id);
    if (result?.success) {
      setList((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, is_active: !!result.is_active } : t
        )
      );
    } else if (result?.error) {
      alert(result.error);
    }
    setLoadingId(null);
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Excluir este anúncio permanentemente?")) return;
    setLoadingId(id);
    const result = await deleteTractor(id);
    if (result?.success) {
      setList((prev) => prev.filter((t) => t.id !== id));
    } else if (result?.error) {
      alert(result.error);
    }
    setLoadingId(null);
    router.refresh();
  }

  if (list.length === 0) {
    return (
      <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
        <Megaphone className="w-16 h-16 text-earth-300 mx-auto mb-4" />
        <h3 className="text-lg font-bold text-earth-900">
          Você ainda não publicou anúncios
        </h3>
        <p className="mt-2 text-earth-500 mb-6">
          Publique um trator para começar a intermediação.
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
          <div className="md:w-48 h-36 bg-earth-100 rounded-lg overflow-hidden flex-shrink-0">
            {t.images[0] ? (
              <img
                src={t.images[0].image_url}
                alt={t.titulo}
                className="w-full h-full object-cover"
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
              {new Intl.NumberFormat("pt-BR", {
                style: "currency",
                currency: "BRL",
              }).format(t.preco)}
            </div>
          </div>

          <div className="flex md:flex-col gap-2 md:min-w-[140px]">
            <Link
              href={`/anuncios/${t.id}`}
              className="text-center bg-primary-50 text-primary-800 hover:bg-primary-100 font-semibold px-3 py-2 rounded-lg text-sm"
            >
              Ver
            </Link>
            <Link
              href={`/anuncios/${t.id}/editar`}
              className="text-center bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 font-semibold px-3 py-2 rounded-lg text-sm"
            >
              Editar
            </Link>
            <button
              type="button"
              disabled={loadingId === t.id}
              onClick={() => handleToggle(t.id)}
              className="bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 font-semibold px-3 py-2 rounded-lg text-sm"
            >
              {t.is_active ? "Desativar" : "Ativar"}
            </button>
            <button
              type="button"
              disabled={loadingId === t.id}
              onClick={() => handleDelete(t.id)}
              className="bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 font-semibold px-3 py-2 rounded-lg text-sm"
            >
              Excluir
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
