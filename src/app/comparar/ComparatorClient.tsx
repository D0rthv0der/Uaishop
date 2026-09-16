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
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(favoriteIds.length > 0);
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
      value: (tractor: CompareTractor) =>
        new Intl.NumberFormat("pt-BR", {
          style: "currency",
          currency: "BRL",
        }).format(tractor.preco),
      rank: (tractor: CompareTractor) =>
        rankCompareValue(precoValues, tractor.preco, true, selectedTractors.length),
      emphasize: true,
    },
  ];

  const stickyLabel =
    "sticky left-0 z-20 bg-white text-left text-xs font-medium text-earth-500 shadow-[8px_0_12px_-10px_rgba(28,25,23,0.35)] sm:text-sm";
  const tractorCol =
    "min-w-[8.75rem] align-top sm:min-w-[15rem] lg:min-w-[18rem]";

  return (
    <div className="space-y-12">
      {selectedTractors.length > 0 && (
        <div>
          <p className="mb-3 text-sm text-earth-500 md:hidden">
            Deslize para o lado para ver os tratores lado a lado.
          </p>
          <div className="-mx-4 overflow-x-auto overscroll-x-contain px-4 pb-2 touch-pan-x md:mx-0 md:px-0">
            <table className="w-full min-w-max border-separate border-spacing-0 rounded-xl border border-earth-200 bg-white">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className={`${stickyLabel} min-w-[5.5rem] w-[5.5rem] border-b border-earth-100 px-2 py-3 sm:min-w-40 sm:w-40 sm:px-4`}
                  >
                    <span className="sr-only">Critério</span>
                  </th>
                  {selectedTractors.map((tractor) => (
                    <th
                      key={tractor.id}
                      scope="col"
                      className={`${tractorCol} border-b border-l border-earth-100 p-0`}
                    >
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => toggleSelection(tractor.id)}
                          className="absolute top-2 right-2 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-earth-500 shadow-md hover:bg-red-50 hover:text-red-500"
                          title="Remover da comparação"
                          aria-label={`Remover ${tractor.model.brand.nome} ${tractor.model.nome}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <div className="h-28 bg-earth-100 sm:h-40">
                          {tractor.images?.[0] ? (
                            <img
                              src={tractor.images[0].image_url}
                              alt={tractor.titulo}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-earth-400">
                              Sem imagem
                            </div>
                          )}
                        </div>
                        <div className="px-3 py-3 text-left sm:px-4">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-earth-400">
                            {tractor.model.brand.nome}
                          </p>
                          <p className="mt-0.5 text-sm font-bold leading-snug text-earth-900 sm:text-base">
                            {tractor.model.nome}
                          </p>
                        </div>
                      </div>
                    </th>
                  ))}
                  {showPlaceholder ? (
                    <th
                      scope="col"
                      className={`${tractorCol} border-b border-l border-dashed border-earth-200 bg-earth-50 p-4 text-center font-normal`}
                    >
                      <ArrowLeftRight className="mx-auto mb-2 h-8 w-8 text-earth-300" />
                      <p className="text-sm font-bold text-earth-700">
                        Selecione outro
                      </p>
                      <p className="mt-1 text-xs text-earth-500">
                        Use a lista abaixo para comparar lado a lado.
                      </p>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {specRows.map((row, index) => {
                  const last = index === specRows.length - 1;
                  return (
                    <tr key={row.label}>
                      <th
                        scope="row"
                        className={`${stickyLabel} ${last ? "" : "border-b border-earth-100"} min-w-[5.5rem] w-[5.5rem] px-2 py-3 sm:min-w-40 sm:w-40 sm:px-4`}
                      >
                        {row.label}
                      </th>
                      {selectedTractors.map((tractor) => {
                        const rank = row.rank?.(tractor) ?? "neutral";
                        return (
                          <td
                            key={`${tractor.id}-${row.label}`}
                            className={`${tractorCol} ${last ? "" : "border-b border-earth-100"} border-l border-earth-100 px-3 py-3 text-center text-sm sm:px-4 ${
                              row.emphasize ? "text-base" : ""
                            }`}
                          >
                            <span className={compareClass(rank)}>
                              {row.value(tractor)}
                            </span>
                          </td>
                        );
                      })}
                      {showPlaceholder ? (
                        <td
                          className={`${tractorCol} ${last ? "" : "border-b border-earth-100"} border-l border-dashed border-earth-200 bg-earth-50`}
                        />
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Barra de Busca */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-earth-200 max-w-3xl mx-auto">
        <label className="block text-sm font-bold text-earth-900 mb-2">Buscar trator para comparar</label>
        <div className="relative">
          <Search className="absolute left-3 top-3.5 w-5 h-5 text-earth-400" />
          <input
            type="search"
            placeholder="Ex: John Deere 8R, Case IH Magnum..."
            className="w-full pl-10 pr-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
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

      {/* Lista de Tratores para Seleção (Favoritos ou Busca) */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-primary-600">
            <Heart className="w-5 h-5" />
            <h2 className="text-lg font-bold text-earth-700">
              {showOnlyFavorites ? "Seus salvos" : "Tratores à venda"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowOnlyFavorites((v) => !v)}
            className="text-sm font-semibold text-primary-700 hover:text-primary-800"
          >
            {showOnlyFavorites ? "Ver todos os tratores" : "Ver só os salvos"}
          </button>
        </div>
        <p className="text-sm text-earth-500 mb-6">Escolha até 3 tratores para comparar</p>
        
        <div className="flex snap-x gap-4 overflow-x-auto overscroll-x-contain pb-6 scrollbar-none sm:gap-6">
          {availableTractors.map((tractor) => (
            <div key={tractor.id} className="w-64 flex-shrink-0 bg-white rounded-xl shadow-sm border border-earth-200 overflow-hidden snap-start group relative">
              <button
                type="button"
                onClick={() => toggleSelection(tractor.id)}
                className="absolute inset-0 z-10 w-full h-full md:opacity-0 md:group-hover:opacity-100 flex items-end justify-center pb-4 bg-gradient-to-t from-primary-900/70 via-transparent to-transparent md:bg-primary-900/40 md:items-center md:pb-0 transition-opacity"
              >
                <span className="bg-white text-primary-800 font-bold px-4 py-2.5 rounded-full shadow-lg">
                  Comparar +
                </span>
              </button>
              
              <div className="h-40 bg-earth-200 relative">
                {tractor.images && tractor.images.length > 0 ? (
                  <img src={tractor.images[0].image_url} alt={tractor.titulo} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-earth-400 text-sm">Sem imagem</div>
                )}
              </div>
              <div className="p-4">
                <div className="text-xs text-earth-400 font-bold uppercase tracking-wider mb-1">{tractor.model.brand.nome}</div>
                <div className="font-bold text-earth-900 text-lg mb-2 truncate">{tractor.titulo}</div>
                <div className="text-primary-700 font-black">
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
                </div>
              </div>
            </div>
          ))}
          
          {availableTractors.length === 0 && (
            <div className="w-full text-center py-12 text-earth-500 bg-white rounded-xl border border-earth-200">
              Nenhum trator encontrado com esse nome.
            </div>
          )}
        </div>
      </div>
      
      <div className="flex justify-center pt-8">
        <Link href="/tratores" className="bg-white border border-primary-700 text-primary-800 hover:bg-primary-50 px-8 py-3 rounded-full font-bold transition-colors flex items-center gap-2 shadow-sm">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>
      </div>

    </div>
  );
}
