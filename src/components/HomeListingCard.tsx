"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { listingYear } from "@/lib/listingYear";
import { priceDropHighlight } from "@/lib/listingHighlights";

export type HomeListing = {
  id: string;
  preco: number;
  precoAnterior?: number | null;
  chegouAgora: boolean;
  cidade_estado: string;
  tipo_servico: string;
  images: { image_url: string }[];
  model: {
    nome: string;
    ano: number;
    brand: { nome: string };
  };
  ano_fabricacao?: number | null;
};

function listingPhoto(url?: string) {
  if (!url) return null;
  if (url.endsWith("/window.svg") || url.endsWith("window.svg")) return null;
  return url;
}

function money(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function HomeListingCard({
  tractor,
  isFavorite,
  onFavorite,
}: {
  tractor: HomeListing;
  isFavorite?: boolean;
  onFavorite: (id: string) => void;
}) {
  const year = listingYear(tractor);
  const title = `${tractor.model.brand.nome} · ${tractor.model.nome} · Ano ${year}`;
  const photo = listingPhoto(tractor.images[0]?.image_url);
  const { dropped, discount } = priceDropHighlight(tractor.preco, tractor.precoAnterior);

  return (
    <article className="group relative">
      <Link
        href={`/anuncios/${tractor.id}`}
        className="absolute inset-0 z-0 rounded-lg"
        aria-label={`Ver anúncio ${title}`}
      />
      <div className="pointer-events-none relative z-10">
        <div className="relative aspect-[4/3] overflow-hidden rounded-lg bg-earth-100">
          {photo ? (
            <img
              src={photo}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-medium text-earth-400">
              Sem imagem
            </div>
          )}
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onFavorite(tractor.id);
            }}
            className={`pointer-events-auto absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-sm ${
              isFavorite ? "text-red-500" : "text-earth-400 hover:text-red-500"
            }`}
            aria-label={isFavorite ? "Remover dos favoritos" : "Favoritar"}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
          </button>
        </div>

        <div className="pt-3">
          {dropped ? (
            <p className="text-[11px] font-extrabold tracking-wide text-primary-700 uppercase">
              Baixou o preço
            </p>
          ) : tractor.chegouAgora ? (
            <p className="text-[11px] font-extrabold tracking-wide text-accent-600 uppercase">
              Chegou agora
            </p>
          ) : null}
          <h3 className="mt-1 line-clamp-2 text-sm font-extrabold text-earth-900 sm:text-base">
            {title}
          </h3>
          <p className="mt-0.5 text-sm text-earth-500">{tractor.tipo_servico}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-base font-extrabold text-earth-900 sm:text-lg">
              {money(tractor.preco)}
            </p>
            {dropped ? (
              <p className="text-sm text-earth-400 line-through">
                {money(tractor.precoAnterior!)}
              </p>
            ) : null}
          </div>
          {dropped && discount > 0 ? (
            <p className="mt-0.5 text-sm font-bold text-primary-700">
              {`${discount}% de desconto`}
            </p>
          ) : null}
          <p className="mt-2 text-sm text-earth-500">{tractor.cidade_estado}</p>
        </div>
      </div>
    </article>
  );
}
