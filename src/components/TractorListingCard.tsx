"use client";

import Link from "next/link";
import { Clock, Heart, MapPin } from "lucide-react";
import { listingYear } from "@/lib/listingYear";
import { priceDropHighlight } from "@/lib/listingHighlights";

export type ListingTractor = {
  id: string;
  titulo: string;
  preco: number;
  precoAnterior?: number | null;
  chegouAgora?: boolean;
  horas_uso: number;
  ano_fabricacao?: number | null;
  cidade_estado: string;
  images: { image_url: string }[];
  model: {
    nome: string;
    potencia: number;
    ano: number;
    brand: { nome: string };
  };
};

function money(value: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
}

export function TractorListingCard({
  tractor,
  isFavorite,
  onFavorite,
}: {
  tractor: ListingTractor;
  isFavorite?: boolean;
  onFavorite?: (id: string) => void;
}) {
  const title = `${tractor.model.brand.nome} ${tractor.model.nome}`;
  const { dropped, discount } = priceDropHighlight(tractor.preco, tractor.precoAnterior);

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-earth-200 bg-white shadow-sm transition-all hover:border-primary-200 hover:shadow-md">
      <Link
        href={`/anuncios/${tractor.id}`}
        className="absolute inset-0 z-0 rounded-xl"
        aria-label={`Ver anúncio ${title}`}
      />
      <div className="pointer-events-none relative z-10 flex flex-grow flex-col">
        <div className="relative h-44 overflow-hidden bg-earth-100 sm:h-52">
          {tractor.images[0] ? (
            <img
              src={tractor.images[0].image_url}
              alt={title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-earth-100 font-medium text-earth-400">
              Sem imagem
            </div>
          )}
          {onFavorite && (
            <button
              type="button"
              onClick={() => onFavorite(tractor.id)}
              className={`pointer-events-auto absolute top-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-sm hover:bg-white ${
                isFavorite ? "text-red-500" : "text-earth-400 hover:text-red-500"
              }`}
              aria-label={isFavorite ? "Remover dos favoritos" : "Favoritar"}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
            </button>
          )}
        </div>
        <div className="flex flex-grow flex-col p-4">
          {dropped ? (
            <p className="mb-1 text-[11px] font-extrabold tracking-wide text-primary-700 uppercase">
              Baixou o preço
            </p>
          ) : tractor.chegouAgora ? (
            <p className="mb-1 text-[11px] font-extrabold tracking-wide text-accent-600 uppercase">
              Chegou agora
            </p>
          ) : null}
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="text-xl font-black leading-none text-primary-700 sm:text-2xl">
              {money(tractor.preco)}
            </p>
            {dropped ? (
              <p className="text-sm text-earth-400 line-through">
                {money(tractor.precoAnterior!)}
              </p>
            ) : null}
          </div>
          {dropped && discount > 0 ? (
            <p className="mt-1 text-sm font-bold text-primary-700">
              {`${discount}% de desconto`}
            </p>
          ) : null}
          <h3 className="mt-2 line-clamp-2 text-lg font-bold leading-tight text-earth-900">
            {title}
          </h3>
          <p className="mt-1 text-sm text-earth-500">
            {listingYear(tractor)} · {tractor.model.potencia} cv
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm text-earth-600">
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-earth-400" />
              {tractor.horas_uso === 0 ? "Novo" : `${tractor.horas_uso} h`}
            </span>
            <span className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-earth-400" />
              <span className="truncate">{tractor.cidade_estado}</span>
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
