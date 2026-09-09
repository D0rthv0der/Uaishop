"use client";

import { FormEvent, useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, Search, Tractor, X } from "lucide-react";
import { toggleFavorite } from "@/app/actions/favorite";
import { TractorListingCard, type ListingTractor } from "@/components/TractorListingCard";
import { BrandStrip } from "@/components/BrandStrip";
import { storeFieldClass, storeLabelClass } from "@/components/storefrontUi";
import { SearchField } from "@/components/SearchField";
import { addSearchHistory } from "@/lib/searchHistory";
import { ESTADOS_BR } from "@/lib/estados";
import { parsePriceFaixas, PRICE_RANGES } from "@/lib/priceRanges";

type FilterOptions = {
  marcas: string[];
  tracoes: string[];
  transmissoes: string[];
  combustiveis: string[];
  servicos: string[];
};

const FILTER_KEYS = [
  "ano",
  "marca",
  "estado",
  "potencia_min",
  "potencia_max",
  "horas_min",
  "horas_max",
  "tracao",
  "transmissao",
  "combustivel",
  "tipo_servico",
] as const;

function FilterFields({
  searchParams,
  filterOptions,
  q,
}: {
  searchParams: URLSearchParams;
  filterOptions: FilterOptions;
  q: string;
}) {
  const faixasSelecionadas = new Set(
    parsePriceFaixas(searchParams.get("preco_faixa")).map((faixa) => faixa.id)
  );

  return (
    <div className="space-y-3">
      <input type="hidden" name="q" value={q} />
      <label className="block">
        <span className={storeLabelClass}>Marca</span>
        <select name="marca" defaultValue={searchParams.get("marca") || ""} className={storeFieldClass}>
          <option value="">Todas</option>
          {filterOptions.marcas.map((marca) => (
            <option key={marca} value={marca}>
              {marca}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={storeLabelClass}>Estado</span>
        <select name="estado" defaultValue={searchParams.get("estado") || ""} className={storeFieldClass}>
          <option value="">Todos os estados</option>
          {ESTADOS_BR.map((estado) => (
            <option key={estado.uf} value={estado.uf}>
              {estado.nome}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={storeLabelClass}>Ano</span>
        <input
          type="number"
          name="ano"
          min={1800}
          max={2030}
          defaultValue={searchParams.get("ano") || ""}
          placeholder="Ex: 2022"
          className={storeFieldClass}
        />
      </label>
      <fieldset>
        <legend className={storeLabelClass}>Preço</legend>
        <ul className="space-y-1">
          {PRICE_RANGES.map((faixa) => (
            <li key={faixa.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-earth-800">
                <input
                  type="checkbox"
                  name="preco_faixa"
                  value={faixa.id}
                  defaultChecked={faixasSelecionadas.has(faixa.id)}
                  className="h-4 w-4 shrink-0 rounded border-earth-300 accent-primary-700"
                />
                {faixa.label}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={storeLabelClass}>Horas mín.</span>
          <input
            type="number"
            name="horas_min"
            min={0}
            defaultValue={searchParams.get("horas_min") || ""}
            className={storeFieldClass}
          />
        </label>
        <label className="block">
          <span className={storeLabelClass}>Horas máx.</span>
          <input
            type="number"
            name="horas_max"
            min={0}
            defaultValue={searchParams.get("horas_max") || ""}
            className={storeFieldClass}
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className={storeLabelClass}>Pot. mín.</span>
          <input
            type="number"
            name="potencia_min"
            min={0}
            defaultValue={searchParams.get("potencia_min") || ""}
            className={storeFieldClass}
          />
        </label>
        <label className="block">
          <span className={storeLabelClass}>Pot. máx.</span>
          <input
            type="number"
            name="potencia_max"
            min={0}
            defaultValue={searchParams.get("potencia_max") || ""}
            className={storeFieldClass}
          />
        </label>
      </div>
      <label className="block">
        <span className={storeLabelClass}>Tipo de serviço</span>
        <select
          name="tipo_servico"
          defaultValue={searchParams.get("tipo_servico") || ""}
          className={storeFieldClass}
        >
          <option value="">Todos</option>
          {filterOptions.servicos.map((servico) => (
            <option key={servico} value={servico}>
              {servico}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={storeLabelClass}>Tração</span>
        <select name="tracao" defaultValue={searchParams.get("tracao") || ""} className={storeFieldClass}>
          <option value="">Todas</option>
          {filterOptions.tracoes.map((tracao) => (
            <option key={tracao} value={tracao}>
              {tracao}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={storeLabelClass}>Transmissão</span>
        <select
          name="transmissao"
          defaultValue={searchParams.get("transmissao") || ""}
          className={storeFieldClass}
        >
          <option value="">Todas</option>
          {filterOptions.transmissoes.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className={storeLabelClass}>Combustível</span>
        <select
          name="combustivel"
          defaultValue={searchParams.get("combustivel") || ""}
          className={storeFieldClass}
        >
          <option value="">Todos</option>
          {filterOptions.combustiveis.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export default function CatalogClient({
  tractors,
  favoriteIds,
  isAuthenticated,
  filterOptions,
  filtersOpenInitially,
}: {
  tractors: ListingTractor[];
  favoriteIds: string[];
  isAuthenticated: boolean;
  filterOptions: FilterOptions;
  filtersOpenInitially: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [showFilters, setShowFilters] = useState(filtersOpenInitially);
  const [favIds, setFavIds] = useState<string[]>(favoriteIds);
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [filtersCleared, setFiltersCleared] = useState(false);
  const paramsString = searchParams.toString();

  useEffect(() => {
    setFiltersCleared(false);
  }, [paramsString]);

  function copySearchKeys(params: URLSearchParams, keys: readonly string[]) {
    for (const key of keys) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
  }

  function buildParams(form?: HTMLFormElement) {
    const params = new URLSearchParams();
    const query = form ? String(new FormData(form).get("q") || q) : q;
    if (query.trim()) params.set("q", query.trim());

    const ordem = form
      ? String(new FormData(form).get("ordem") || searchParams.get("ordem") || "")
      : searchParams.get("ordem") || "";
    if (ordem) params.set("ordem", ordem);

    const priceKeys = ["preco_faixa", "preco_min", "preco_max"] as const;
    if (form) {
      const data = new FormData(form);
      for (const key of FILTER_KEYS) {
        const raw = data.get(key);
        if (raw !== null) {
          const value = String(raw).trim();
          if (value) params.set(key, value);
        } else {
          const value = searchParams.get(key);
          if (value) params.set(key, value);
        }
      }
      if (form.querySelector('[name="preco_faixa"]')) {
        const faixas = data.getAll("preco_faixa").map(String).filter(Boolean);
        if (faixas.length > 0) params.set("preco_faixa", faixas.join(","));
      } else {
        copySearchKeys(params, priceKeys);
      }
    } else {
      copySearchKeys(params, FILTER_KEYS);
      copySearchKeys(params, priceKeys);
    }
    return params;
  }

  function applyFilters(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const params = buildParams(event?.currentTarget);
    const query = params.get("q");
    if (query) addSearchHistory(query);
    startTransition(() => {
      router.push(`/tratores?${params.toString()}`);
      setShowFilters(false);
    });
  }

  function changeSort(ordem: string) {
    const params = buildParams();
    if (ordem) params.set("ordem", ordem);
    else params.delete("ordem");
    startTransition(() => {
      router.push(`/tratores?${params.toString()}`);
    });
  }

  function clearFilters() {
    setQ("");
    setFiltersCleared(true);
    startTransition(() => {
      router.push("/tratores");
      setShowFilters(false);
    });
  }

  async function handleFavorite(tractorId: string) {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }
    const result = await toggleFavorite(tractorId);
    if (result?.success) {
      setFavIds((prev) =>
        prev.includes(tractorId)
          ? prev.filter((id) => id !== tractorId)
          : [...prev, tractorId]
      );
    } else if (
      result?.error?.includes("Entre na sua conta") ||
      result?.error?.includes("autenticado")
    ) {
      router.push("/auth/login");
    }
  }

  const hasActiveFilters = Array.from(searchParams.keys()).some(
    (key) => key !== "filters" && key !== "ordem"
  );
  const activeMarca = searchParams.get("marca") || "";

  function catalogHref(updates: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    params.delete("filters");
    const query = params.toString();
    return query ? `/tratores?${query}` : "/tratores";
  }

  const fieldsParams = filtersCleared ? new URLSearchParams() : searchParams;
  const filterFieldsKey = `${filtersCleared ? "limpo" : "url"}:${fieldsParams.toString() || "sem-filtro"}`;
  function renderFilterForm() {
    return (
      <form key={filterFieldsKey} onSubmit={applyFilters} className="space-y-5">
        <FilterFields
          searchParams={fieldsParams}
          filterOptions={filterOptions}
          q={q}
        />
        <div className="flex flex-col gap-2">
          <button
            type="submit"
            className="min-h-11 w-full rounded-lg bg-primary-700 px-4 py-2.5 font-bold text-white hover:bg-primary-800"
          >
            Aplicar filtros
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="min-h-11 w-full rounded-lg border border-earth-300 px-4 py-2.5 font-semibold text-earth-700 hover:bg-earth-50"
          >
            Limpar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-2 sm:px-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-earth-900 sm:text-3xl">
            Tratores à venda
          </h1>
          <p className="mt-1 text-sm text-earth-500">
            {isPending ? "Filtrando..." : `${tractors.length} anúncio(s)`}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
          <label className="flex w-full items-center gap-2 text-sm text-earth-600 sm:w-auto">
            <span className="hidden sm:inline">Ordenar</span>
            <select
              value={searchParams.get("ordem") || "recente"}
              onChange={(event) => changeSort(event.target.value)}
              className="min-h-11 w-full rounded-lg border border-earth-200 bg-white px-3 py-2 text-base text-earth-900 sm:w-auto sm:text-sm"
            >
              <option value="recente">Mais recentes</option>
              <option value="preco_asc">Menor preço</option>
              <option value="preco_desc">Maior preço</option>
              <option value="ano_desc">Ano mais novo</option>
              <option value="horas_asc">Menor hora de uso</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-earth-200 bg-white px-4 py-2 font-bold text-earth-700 hover:bg-earth-50 sm:w-auto lg:hidden"
          >
            <Filter className="h-4 w-4" />
            Filtros
            {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary-600" />}
          </button>
        </div>
      </div>

      <div className="mb-5 rounded-2xl border border-earth-200 bg-white p-3 shadow-sm sm:p-4">
        <form onSubmit={applyFilters} className="relative">
          <div className="flex items-stretch rounded-full bg-white p-1 pl-4 shadow-sm outline outline-1 outline-earth-200 sm:pl-5">
            <div className="min-w-0 flex-1">
              <SearchField
                variant="hero"
                value={q}
                onChange={setQ}
                placeholder="Buscar por marca, modelo ou localidade"
                onPick={(query) => {
                  setQ(query);
                  addSearchHistory(query);
                  const params = buildParams();
                  params.set("q", query);
                  startTransition(() => {
                    router.push(`/tratores?${params.toString()}`);
                  });
                }}
              />
            </div>
            <button
              type="submit"
              className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#5d8d0e] px-4 text-sm font-bold text-white hover:bg-[#4e780c] focus-visible:outline-offset-0 sm:px-6"
            >
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Buscar</span>
              <span className="sr-only sm:hidden">Buscar</span>
            </button>
          </div>
        </form>
        <div className="mt-4">
          <BrandStrip
            items={filterOptions.marcas.map((nome) => ({
              nome,
              href: catalogHref({ marca: activeMarca === nome ? null : nome }),
              active: activeMarca === nome,
            }))}
          />
        </div>
      </div>

      <div className="flex gap-8">
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-24 rounded-2xl border border-earth-200 bg-white p-4 shadow-sm">
            <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-earth-500">
              Filtros
            </h2>
            {renderFilterForm()}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          {hasActiveFilters && (
            <div className="mb-4">
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-semibold text-primary-700 hover:text-primary-800"
              >
                Limpar filtros
              </button>
            </div>
          )}

          {tractors.length === 0 ? (
            <div className="rounded-xl border border-earth-200 bg-white py-20 text-center">
              <Tractor className="mx-auto mb-4 h-16 w-16 text-earth-300" />
              <h3 className="text-lg font-bold text-earth-900">Nenhum trator encontrado.</h3>
              <p className="mt-2 text-earth-500">
                {hasActiveFilters
                  ? "Tente ajustar ou limpar os filtros."
                  : "Seja o primeiro a anunciar um trator."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {tractors.map((tractor) => (
                <TractorListingCard
                  key={tractor.id}
                  tractor={tractor}
                  isFavorite={favIds.includes(tractor.id)}
                  onFavorite={handleFavorite}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-earth-900/40"
            aria-label="Fechar filtros"
            onClick={() => setShowFilters(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="filtros-titulo"
            className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-xl sm:rounded-xl"
          >
            <div className="sticky top-0 flex items-center justify-between border-b border-earth-100 bg-white p-5">
              <h2 id="filtros-titulo" className="flex items-center gap-2 text-xl font-bold text-earth-900">
                <Filter className="h-5 w-5 text-primary-700" />
                Filtrar tratores
              </h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="flex h-11 w-11 items-center justify-center rounded-lg text-earth-400 hover:bg-earth-50 hover:text-earth-700"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-5">{renderFilterForm()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
