"use client";

import Link from "next/link";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useState, useTransition, FormEvent } from "react";
import {
  Search,
  Tractor,
  Heart,
  MapPin,
  Zap,
  Clock,
  Settings,
  Filter,
  X,
} from "lucide-react";
import { toggleFavorite } from "@/app/actions/favorite";

type TractorCard = {
  id: string;
  titulo: string;
  preco: number;
  horas_uso: number;
  cidade_estado: string;
  tipo_servico: string;
  images: { image_url: string }[];
  model: {
    nome: string;
    potencia: number;
    ano: number;
    tracao: string;
    transmissao: string;
    combustivel: string;
    brand: { nome: string };
  };
};

type FilterOptions = {
  tracoes: string[];
  transmissoes: string[];
  combustiveis: string[];
  servicos: string[];
};

export default function CatalogClient({
  tractors,
  favoriteIds,
  isAuthenticated,
  user,
  filterOptions,
  filtersOpenInitially,
}: {
  tractors: TractorCard[];
  favoriteIds: string[];
  isAuthenticated: boolean;
  user: { nome: string; foto_perfil?: string | null } | null;
  filterOptions: FilterOptions;
  filtersOpenInitially: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [showFilters, setShowFilters] = useState(filtersOpenInitially);
  const [favIds, setFavIds] = useState<string[]>(favoriteIds);
  const [q, setQ] = useState(searchParams.get("q") || "");

  function applyFilters(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    const form = e?.currentTarget;
    const params = new URLSearchParams();

    const query = form
      ? (new FormData(form).get("q") as string) || q
      : q;
    if (query.trim()) params.set("q", query.trim());

    if (form) {
      const fd = new FormData(form);
      for (const key of [
        "ano",
        "potencia_min",
        "potencia_max",
        "tracao",
        "transmissao",
        "combustivel",
        "tipo_servico",
        "preco_min",
        "preco_max",
        "cultivo",
      ]) {
        const val = (fd.get(key) as string) || "";
        if (val.trim()) params.set(key, val.trim());
      }
    } else {
      for (const key of [
        "ano",
        "potencia_min",
        "potencia_max",
        "tracao",
        "transmissao",
        "combustivel",
        "tipo_servico",
        "preco_min",
        "preco_max",
        "cultivo",
      ]) {
        const val = searchParams.get(key);
        if (val) params.set(key, val);
      }
    }

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
      setShowFilters(false);
    });
  }

  function clearFilters() {
    setQ("");
    startTransition(() => {
      router.push(pathname);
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
    } else if (result?.error?.includes("autenticado")) {
      router.push("/auth/login");
    }
  }

  const hasActiveFilters = Array.from(searchParams.keys()).some(
    (k) => k !== "filters"
  );

  return (
    <div className="p-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-earth-900">
            Catálogo de Tratores
          </h1>
          <p className="text-earth-500 mt-1">
            Encontre o maquinário ideal para sua safra.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <form
            onSubmit={(e) => applyFilters(e)}
            className="relative flex-grow sm:w-80"
          >
            <input
              type="text"
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar modelos, marcas ou especificações..."
              className="w-full pl-4 pr-10 py-2.5 border border-earth-200 rounded-lg shadow-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none text-sm bg-white text-earth-900"
            />
            <button
              type="submit"
              className="absolute right-3 top-2.5 text-earth-400 hover:text-primary-700"
              aria-label="Buscar"
            >
              <Search className="w-5 h-5" />
            </button>
          </form>
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            className="bg-white border border-earth-200 text-earth-700 hover:bg-earth-50 px-5 py-2.5 rounded-lg font-bold shadow-sm transition-colors whitespace-nowrap flex items-center justify-center gap-2"
          >
            <Filter className="w-4 h-4" /> Filtros
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-primary-600" />
            )}
          </button>
          <Link
            href={isAuthenticated ? "/anuncios/novo" : "/auth/register"}
            className="bg-primary-800 hover:bg-primary-900 text-white px-5 py-2.5 rounded-lg font-bold shadow-sm transition-colors whitespace-nowrap text-center"
          >
            Publicar anúncio
          </Link>
          {user ? (
            <Link
              href="/perfil"
              className="flex items-center gap-2 whitespace-nowrap text-earth-800 hover:text-primary-800 transition-colors"
              title="Editar perfil"
            >
              <div className="w-9 h-9 rounded-full bg-primary-100 overflow-hidden flex items-center justify-center text-primary-800 font-bold text-sm flex-shrink-0">
                {user.foto_perfil ? (
                  <img
                    src={user.foto_perfil}
                    alt={user.nome}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  user.nome.charAt(0).toUpperCase()
                )}
              </div>
              <span className="text-sm font-medium">{user.nome}</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/login"
                className="px-5 py-2.5 rounded-lg font-bold text-primary-800 bg-white border border-earth-200 hover:bg-earth-50 shadow-sm transition-colors whitespace-nowrap text-center"
              >
                Entrar
              </Link>
              <Link
                href="/auth/register"
                className="px-5 py-2.5 rounded-lg font-bold text-primary-800 bg-primary-50 hover:bg-primary-100 border border-primary-100 transition-colors whitespace-nowrap text-center"
              >
                Criar Conta
              </Link>
            </div>
          )}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mb-6 flex items-center gap-3 flex-wrap">
          <span className="text-sm text-earth-500">
            {isPending ? "Filtrando..." : `${tractors.length} resultado(s)`}
          </span>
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
        <div className="text-center py-20 bg-white rounded-xl border border-earth-200 shadow-sm">
          <Tractor className="w-16 h-16 text-earth-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-earth-900">
            Nenhum trator encontrado.
          </h3>
          <p className="mt-2 text-earth-500">
            {hasActiveFilters
              ? "Tente ajustar ou limpar os filtros."
              : "Seja o primeiro a publicar um anúncio no UaiShop!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {tractors.map((tractor) => {
            const isFav = favIds.includes(tractor.id);
            return (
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

                  <button
                    type="button"
                    onClick={() => handleFavorite(tractor.id)}
                    className={`absolute top-3 right-3 bg-white/90 hover:bg-white w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                      isFav ? "text-red-500" : "text-earth-400 hover:text-red-500"
                    }`}
                    aria-label={isFav ? "Remover dos favoritos" : "Favoritar"}
                  >
                    <Heart
                      className={`w-4 h-4 ${isFav ? "fill-current" : ""}`}
                    />
                  </button>
                </div>

                <div className="p-5 flex-grow flex flex-col">
                  <h3 className="text-xl font-bold text-earth-900 line-clamp-2 leading-tight mb-1">
                    {tractor.model.brand.nome} {tractor.model.nome}
                  </h3>
                  <div className="text-sm text-earth-500 flex items-center gap-1.5 mb-4">
                    <MapPin className="w-4 h-4 text-earth-400" />{" "}
                    {tractor.cidade_estado}
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm text-earth-600 mb-6 flex-grow">
                    <div>
                      <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">
                        Potência
                      </div>
                      <div className="flex items-center gap-1.5 font-medium text-earth-800">
                        <Zap className="w-4 h-4 text-earth-400" />{" "}
                        {tractor.model.potencia} cv
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">
                        Uso
                      </div>
                      <div className="flex items-center gap-1.5 font-medium text-earth-800">
                        <Clock className="w-4 h-4 text-earth-400" />{" "}
                        {tractor.horas_uso === 0
                          ? "Novo"
                          : `${tractor.horas_uso} h`}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">
                        Tração
                      </div>
                      <div className="flex items-center gap-1.5 font-medium text-earth-800">
                        <Settings className="w-4 h-4 text-earth-400" />{" "}
                        {tractor.model.tracao}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-between items-end pt-4 border-t border-earth-100">
                    <div>
                      <div className="text-xs text-earth-400 uppercase tracking-wider font-semibold mb-1">
                        Preço
                      </div>
                      <div className="text-2xl font-black text-primary-700 leading-none">
                        {new Intl.NumberFormat("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        }).format(tractor.preco)}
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
            );
          })}
        </div>
      )}

      {showFilters && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-earth-900/40"
            onClick={() => setShowFilters(false)}
          />
          <div className="relative bg-white rounded-xl shadow-xl border border-earth-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-earth-100 sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-earth-900 flex items-center gap-2">
                <Filter className="w-5 h-5 text-primary-700" /> Filtrar tratores
              </h2>
              <button
                type="button"
                onClick={() => setShowFilters(false)}
                className="text-earth-400 hover:text-earth-700"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={applyFilters} className="p-5 space-y-4">
              <input type="hidden" name="q" value={q} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Ano
                  </label>
                  <input
                    type="number"
                    name="ano"
                    min={1800}
                    max={2030}
                    defaultValue={searchParams.get("ano") || ""}
                    placeholder="Ex: 2022"
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Tipo de tração
                  </label>
                  <select
                    name="tracao"
                    defaultValue={searchParams.get("tracao") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  >
                    <option value="">Todos</option>
                    {filterOptions.tracoes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Potência mín. (cv)
                  </label>
                  <input
                    type="number"
                    name="potencia_min"
                    min={0}
                    defaultValue={searchParams.get("potencia_min") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Potência máx. (cv)
                  </label>
                  <input
                    type="number"
                    name="potencia_max"
                    min={0}
                    defaultValue={searchParams.get("potencia_max") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Transmissão
                  </label>
                  <select
                    name="transmissao"
                    defaultValue={searchParams.get("transmissao") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  >
                    <option value="">Todas</option>
                    {filterOptions.transmissoes.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Combustível
                  </label>
                  <select
                    name="combustivel"
                    defaultValue={searchParams.get("combustivel") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  >
                    <option value="">Todos</option>
                    {filterOptions.combustiveis.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Tipo de serviço
                  </label>
                  <select
                    name="tipo_servico"
                    defaultValue={searchParams.get("tipo_servico") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  >
                    <option value="">Todos</option>
                    {filterOptions.servicos.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                    <option value="Plantio">Plantio</option>
                    <option value="Colheita">Colheita</option>
                    <option value="Preparo de solo">Preparo de solo</option>
                    <option value="Pecuária">Pecuária</option>
                    <option value="Geral">Geral</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Tipo de cultivo
                  </label>
                  <select
                    name="cultivo"
                    defaultValue={searchParams.get("cultivo") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  >
                    <option value="">Todos</option>
                    <option value="hortifruti">Hortifruti</option>
                    <option value="cafe">Café / Perenes</option>
                    <option value="graos">Grãos</option>
                    <option value="pecuaria">Pecuária</option>
                    <option value="misto">Misto</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Preço mín. (R$)
                  </label>
                  <input
                    type="number"
                    name="preco_min"
                    min={0}
                    step="0.01"
                    defaultValue={searchParams.get("preco_min") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-earth-700 mb-1">
                    Preço máx. (R$)
                  </label>
                  <input
                    type="number"
                    name="preco_max"
                    min={0}
                    step="0.01"
                    defaultValue={searchParams.get("preco_max") || ""}
                    className="w-full px-3 py-2 border border-earth-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-earth-100">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex-1 px-4 py-2.5 rounded-lg border border-earth-300 text-earth-700 font-semibold hover:bg-earth-50"
                >
                  Limpar filtros
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-lg bg-primary-700 hover:bg-primary-800 text-white font-bold"
                >
                  Ver recomendações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
