"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ArrowLeftRight, Search, Heart, ArrowLeft } from "lucide-react";
import {
  COMPARE_MAX,
  matchesCompareSearch,
  rankCompareValue,
  toggleCompareSelection,
  type CompareRank,
  type CompareTractor,
} from "@/lib/compareTractors";
import { formatBRL } from "@/lib/money";
import { ListingPhoto } from "@/components/ListingPhoto";

export default function ComparatorClient({
  tractors,
  favoriteIds = [],
  initialSelectedIds = [],
}: {
  tractors: CompareTractor[];
  favoriteIds?: string[];
  initialSelectedIds?: string[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(() =>
    favoriteIds.some((id) => tractors.some((tractor) => tractor.id === id))
  );
  const [limitMessage, setLimitMessage] = useState("");

  const selectedTractors = selectedIds
    .map((id) => tractors.find((t) => t.id === id))
    .filter((t): t is CompareTractor => Boolean(t));

  const toggleSelection = (id: string) => {
    const result = toggleCompareSelection(selectedIds, id, COMPARE_MAX);
    setSelectedIds(result.ids);
    setLimitMessage(
      result.limitReached
        ? "Você pode comparar no máximo 3 tratores por vez."
        : ""
    );
  };

  const availableTractors = tractors.filter(
    (t) =>
      !selectedIds.includes(t.id) &&
      (!showOnlyFavorites || favoriteIds.includes(t.id)) &&
      matchesCompareSearch(t, searchTerm)
  );

  function compareClass(rank: CompareRank) {
    if (rank === "worst") return "font-bold text-red-500";
    if (rank === "best") return "font-bold text-primary-700";
    return "font-bold text-earth-800";
  }

  const horasValues = selectedTractors.map((t) => t.horas_uso);
  const precoValues = selectedTractors.map((t) => t.preco);
  const showPlaceholder = selectedTractors.length > 0 && selectedTractors.length < 2;
  const specRows = [
    {
      label: "Tipo de serviço",
      value: (tractor: CompareTractor) => tractor.tipo_servico,
    },
    {
      label: "Tração",
      value: (tractor: CompareTractor) => tractor.model.tracao,
    },
    {
      label: "Horas de uso",
      value: (tractor: CompareTractor) => `${tractor.horas_uso} h`,
      rank: (tractor: CompareTractor) =>
        rankCompareValue(horasValues, tractor.horas_uso, true, selectedTractors.length),
    },
    {
      label: "Potência",
      value: (tractor: CompareTractor) => `${tractor.model.potencia} cv`,
    },
    {
      label: "Transmissão",
      value: (tractor: CompareTractor) => tractor.model.transmissao,
    },
    {
      label: "Combustível",
      value: (tractor: CompareTractor) => tractor.model.combustivel,
    },
    {
      label: "Preço",
      value: (tractor: CompareTractor) => formatBRL(tractor.preco),
      rank: (tractor: CompareTractor) =>
        rankCompareValue(precoValues, tractor.preco, true, selectedTractors.length),
      emphasize: true,
    },
  ];

  const columns = [
    ...selectedTractors.map((tractor) => ({ type: "tractor" as const, tractor })),
    ...(showPlaceholder ? [{ type: "placeholder" as const }] : []),
  ];

  return (
    <div className="space-y-8 sm:space-y-12">
      {selectedTractors.length > 0 && (
        <>
          {/* Mobile: um card por trator, leitura vertical sem scroll lateral */}
          <div className="space-y-4 md:hidden">
            <p className="text-sm text-earth-500">
              {selectedTractors.length} de {COMPARE_MAX} selecionados. Compare os dados abaixo.
            </p>
            {selectedTractors.map((tractor) => (
              <article
                key={tractor.id}
                className="overflow-hidden rounded-xl border border-earth-200 bg-white shadow-sm"
              >
                <div className="relative h-44 bg-earth-100">
                  <ListingPhoto
                    src={tractor.images?.[0]?.image_url}
                    alt={tractor.titulo}
                    mode="thumb"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => toggleSelection(tractor.id)}
                    className="absolute top-3 right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white text-earth-600 shadow-md hover:bg-red-50 hover:text-red-500"
                    title="Remover da comparação"
                    aria-label={`Remover ${tractor.model.brand.nome} ${tractor.model.nome}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="border-b border-earth-100 px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-earth-400">
                    {tractor.model.brand.nome}
                  </p>
                  <h3 className="mt-0.5 text-lg font-bold text-earth-900">{tractor.model.nome}</h3>
                  <p className="mt-1 truncate text-sm text-earth-500">{tractor.titulo}</p>
                </div>
                <dl className="divide-y divide-earth-100">
                  {specRows.map((row) => {
                    const rank = row.rank?.(tractor) ?? "neutral";
                    return (
                      <div
                        key={row.label}
                        className="flex items-start justify-between gap-4 px-4 py-3"
                      >
                        <dt className="shrink-0 text-sm text-earth-500">{row.label}</dt>
                        <dd
                          className={`min-w-0 text-right text-sm break-words ${
                            row.emphasize ? "text-base" : ""
                          } ${compareClass(rank)}`}
                        >
                          {row.value(tractor)}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </article>
            ))}
            {showPlaceholder ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-earth-300 bg-earth-50 px-4 py-8 text-center">
                <ArrowLeftRight className="mb-2 h-8 w-8 text-earth-300" />
                <p className="text-sm font-bold text-earth-700">Selecione outro trator</p>
                <p className="mt-1 text-xs text-earth-500">Use a lista abaixo para completar a comparação.</p>
              </div>
            ) : null}
          </div>

          {/* Desktop/tablet: tabela lado a lado */}
          <div className="hidden md:block">
            <div className="flex overflow-hidden rounded-xl border border-earth-200 bg-white">
              <div className="relative z-10 w-40 shrink-0 border-r border-earth-100 bg-white lg:w-44">
                <div className="border-b border-earth-100">
                  <div className="h-40" aria-hidden />
                  <div className="flex h-16 flex-col justify-center px-4">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wide text-transparent">
                      .
                    </p>
                    <p className="mt-0.5 truncate text-base font-bold text-transparent">.</p>
                  </div>
                </div>
                {specRows.map((row, index) => (
                  <div
                    key={row.label}
                    title={row.label}
                    className={`flex h-14 items-center px-4 text-sm font-medium text-earth-500 ${
                      index < specRows.length - 1 ? "border-b border-earth-100" : ""
                    }`}
                  >
                    <span className="line-clamp-2">{row.label}</span>
                  </div>
                ))}
              </div>

              <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain">
                <div className="flex w-max min-w-full">
                  {columns.map((column, columnIndex) => {
                    if (column.type === "placeholder") {
                      return (
                        <div
                          key="placeholder"
                          className="w-60 shrink-0 border-l border-dashed border-earth-200 bg-earth-50 lg:w-72"
                        >
                          <div className="border-b border-earth-100">
                            <div className="flex h-40 flex-col items-center justify-center px-4 text-center">
                              <ArrowLeftRight className="mb-2 h-8 w-8 text-earth-300" />
                              <p className="text-sm font-bold text-earth-700">Selecione outro</p>
                              <p className="mt-1 text-xs text-earth-500">Use a lista abaixo.</p>
                            </div>
                            <div className="h-16" aria-hidden />
                          </div>
                          {specRows.map((row, index) => (
                            <div
                              key={row.label}
                              className={`h-14 ${
                                index < specRows.length - 1 ? "border-b border-earth-100" : ""
                              }`}
                            />
                          ))}
                        </div>
                      );
                    }

                    const tractor = column.tractor;
                    return (
                      <div
                        key={tractor.id}
                        className={`w-60 shrink-0 bg-white lg:w-72 ${
                          columnIndex >= 0 ? "border-l border-earth-100" : ""
                        }`}
                      >
                        <div className="relative border-b border-earth-100">
                          <button
                            type="button"
                            onClick={() => toggleSelection(tractor.id)}
                            className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-earth-500 shadow-md hover:bg-red-50 hover:text-red-500"
                            title="Remover da comparação"
                            aria-label={`Remover ${tractor.model.brand.nome} ${tractor.model.nome}`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                          <div className="relative h-40 bg-earth-100">
                            <ListingPhoto
                              src={tractor.images?.[0]?.image_url}
                              alt={tractor.titulo}
                              mode="thumb"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex h-16 flex-col justify-center px-4 text-left">
                            <p className="truncate text-[11px] font-bold uppercase tracking-wide text-earth-400">
                              {tractor.model.brand.nome}
                            </p>
                            <p className="mt-0.5 truncate text-base font-bold text-earth-900">
                              {tractor.model.nome}
                            </p>
                          </div>
                        </div>
                        {specRows.map((row, index) => {
                          const rank = row.rank?.(tractor) ?? "neutral";
                          return (
                            <div
                              key={row.label}
                              className={`flex h-14 items-center justify-center px-4 text-center text-sm ${
                                row.emphasize ? "text-base" : ""
                              } ${index < specRows.length - 1 ? "border-b border-earth-100" : ""}`}
                            >
                              <span className={`truncate ${compareClass(rank)}`}>
                                {row.value(tractor)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <div className="mx-auto max-w-3xl rounded-xl border border-earth-200 bg-white p-4 shadow-sm sm:p-6">
        <label className="mb-2 block text-sm font-bold text-earth-900">
          Buscar trator para comparar
        </label>
        <div className="relative">
          <Search className="absolute top-3.5 left-3 h-5 w-5 text-earth-400" />
          <input
            type="search"
            placeholder="Ex: John Deere 8R, Case IH Magnum..."
            className="w-full rounded-lg border border-earth-300 py-3 pr-4 pl-10 outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {limitMessage ? (
          <p className="mt-3 text-sm font-medium text-accent-600" role="status">
            {limitMessage}
          </p>
        ) : null}
      </div>

      <div>
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-primary-600">
            <Heart className="h-5 w-5 shrink-0" />
            <h2 className="text-lg font-bold text-earth-700">
              {showOnlyFavorites ? "Seus salvos" : "Tratores à venda"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowOnlyFavorites((v) => !v)}
            className="self-start text-sm font-semibold text-primary-700 hover:text-primary-800 sm:self-auto"
          >
            {showOnlyFavorites ? "Ver todos os tratores" : "Ver só os salvos"}
          </button>
        </div>
        <p className="mb-4 text-sm text-earth-500 sm:mb-6">
          Escolha até {COMPARE_MAX} tratores para comparar
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {availableTractors.map((tractor) => (
            <div
              key={tractor.id}
              className="group relative overflow-hidden rounded-xl border border-earth-200 bg-white"
            >
              <button
                type="button"
                onClick={() => toggleSelection(tractor.id)}
                className="absolute inset-0 z-10 flex items-end justify-center bg-gradient-to-t from-primary-900/70 via-transparent to-transparent pb-4 transition-opacity sm:items-center sm:bg-primary-900/40 sm:pb-0 sm:opacity-0 sm:group-hover:opacity-100"
              >
                <span className="rounded-full bg-white px-4 py-2.5 font-bold text-primary-800 shadow-lg">
                  Comparar +
                </span>
              </button>

              <div className="relative h-40 bg-earth-200 sm:h-44">
                <ListingPhoto
                  src={tractor.images?.[0]?.image_url}
                  alt={tractor.titulo}
                  mode="thumb"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-4">
                <div className="mb-1 text-xs font-bold tracking-wider text-earth-400 uppercase">
                  {tractor.model.brand.nome}
                </div>
                <div className="mb-2 line-clamp-2 text-base font-bold text-earth-900 sm:text-lg">
                  {tractor.titulo}
                </div>
                <div className="font-black text-primary-700">{formatBRL(tractor.preco)}</div>
              </div>
            </div>
          ))}

          {availableTractors.length === 0 && (
            <div className="col-span-full rounded-xl border border-earth-200 bg-white py-12 text-center text-earth-500">
              {searchTerm.trim()
                ? "Nenhum trator encontrado com esse nome."
                : showOnlyFavorites
                  ? "Nenhum outro salvo nesta lista."
                  : "Nenhum trator à venda para comparar."}
            </div>
          )}
        </div>
      </div>

      <div className="flex justify-center pt-4 sm:pt-8">
        <Link
          href="/tratores"
          className="flex min-h-11 items-center gap-2 rounded-full border border-primary-700 bg-white px-8 py-3 font-bold text-primary-800 shadow-sm transition-colors hover:bg-primary-50"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Link>
      </div>
    </div>
  );
}
