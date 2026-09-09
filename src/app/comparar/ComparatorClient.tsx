"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ArrowLeftRight, Search, Heart, ArrowRight, ArrowLeft } from "lucide-react";

export default function ComparatorClient({
  tractors,
  favoriteIds = [],
  initialSelectedIds = [],
}: {
  tractors: any[];
  favoriteIds?: string[];
  initialSelectedIds?: string[];
}) {
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSelectedIds);
  const [searchTerm, setSearchTerm] = useState("");
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(favoriteIds.length > 0);

  const selectedTractors = selectedIds.map(id => tractors.find(t => t.id === id)).filter(Boolean);

  const toggleSelection = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((tId) => tId !== id));
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      } else {
        alert("Você pode comparar no máximo 3 tratores por vez.");
      }
    }
  };

  const availableTractors = tractors.filter(t => 
    !selectedIds.includes(t.id) && 
    (!showOnlyFavorites || favoriteIds.includes(t.id)) &&
    (t.titulo.toLowerCase().includes(searchTerm.toLowerCase()) || 
     t.model.brand.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
     t.model.nome.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  function rankValue(
    values: number[],
    value: number,
    higherIsWorse: boolean
  ): "best" | "worst" | "neutral" {
    if (selectedTractors.length < 2) return "neutral";
    const distinct = [...new Set(values)];
    if (distinct.length <= 1) return "neutral";
    const worst = higherIsWorse ? Math.max(...values) : Math.min(...values);
    const best = higherIsWorse ? Math.min(...values) : Math.max(...values);
    if (value === worst) return "worst";
    if (value === best) return "best";
    return "neutral";
  }

  function compareClass(rank: "best" | "worst" | "neutral", extra = "") {
    if (rank === "worst") return `font-bold text-red-500 text-right ${extra}`;
    if (rank === "best") return `font-bold text-primary-700 text-right ${extra}`;
    return `font-bold text-earth-800 text-right ${extra}`;
  }

  const horasValues = selectedTractors.map((t) => t.horas_uso);
  const precoValues = selectedTractors.map((t) => t.preco);

  return (
    <div className="space-y-12">
      
      {/* Área de Comparação Principal */}
      {selectedTractors.length > 0 && (
        <div className="flex flex-col md:flex-row gap-6 justify-center">
          {selectedTractors.map((tractor) => (
            <div key={tractor.id} className="w-full md:w-1/2 lg:w-1/3 bg-white rounded-xl shadow-sm border border-earth-200 overflow-hidden relative">
              <button 
                onClick={() => toggleSelection(tractor.id)}
                className="absolute top-3 right-3 bg-white hover:bg-red-50 text-earth-500 hover:text-red-500 w-11 h-11 rounded-full flex items-center justify-center shadow-md z-10 transition-colors"
                title="Remover"
              >
                <X className="w-4 h-4" />
              </button>
              
              <div className="h-64 bg-earth-100 relative">
                {tractor.images && tractor.images.length > 0 ? (
                  <img src={tractor.images[0].image_url} alt={tractor.titulo} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-earth-400">Sem imagem</div>
                )}
              </div>
              
              <div className="p-6">
                <h3 className="text-xl font-bold text-earth-900 mb-8">{tractor.model.brand.nome} {tractor.model.nome}</h3>
                
                <div className="space-y-4">
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Tipo de Serviço</span>
                    <span className="font-bold text-earth-800 text-right">{tractor.tipo_servico}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Tipo de Tração</span>
                    <span className="font-bold text-primary-600 text-right">{tractor.model.tracao}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Horas Trabalhadas</span>
                    <span className={compareClass(rankValue(horasValues, tractor.horas_uso, true))}>
                      {tractor.horas_uso}h
                    </span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Potência</span>
                    <span className="font-bold text-primary-600 text-right">{tractor.model.potencia} cv</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Transmissão</span>
                    <span className="font-bold text-earth-800 text-right">{tractor.model.transmissao}</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-earth-100">
                    <span className="text-sm text-earth-500">Tipo de Combustível</span>
                    <span className="font-bold text-earth-800 text-right">{tractor.model.combustivel}</span>
                  </div>
                  <div className="flex justify-between items-center py-3">
                    <span className="text-sm text-earth-500">Preço</span>
                    <span className={compareClass(rankValue(precoValues, tractor.preco, true), "text-lg")}>
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {selectedTractors.length > 0 && selectedTractors.length < 2 && (
            <div className="flex min-h-64 w-full items-center justify-center rounded-xl border-2 border-dashed border-earth-300 bg-earth-50/50 md:min-h-[600px] md:w-1/2 lg:w-1/3">
              <div className="text-center p-8">
                <ArrowLeftRight className="w-16 h-16 text-earth-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-earth-700">Selecione outro trator</h3>
                <p className="text-earth-500 text-sm mt-2">Use a busca ou a lista abaixo para adicionar um trator à comparação.</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Barra de Busca */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-earth-200 max-w-3xl mx-auto">
        <label className="block text-sm font-bold text-earth-900 mb-2">Buscar trator para comparar</label>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-grow">
            <Search className="absolute left-3 top-3.5 w-5 h-5 text-earth-400" />
            <input 
              type="text" 
              placeholder="Ex: John Deere 8R, Case IH Magnum..." 
              className="w-full pl-10 pr-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <button className="bg-primary-900 hover:bg-primary-800 text-white px-8 py-3 rounded-lg font-bold transition-colors whitespace-nowrap flex items-center justify-center gap-2">
            Buscar <ArrowRight className="w-4 h-4" />
          </button>
        </div>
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
                <button className="absolute top-2 right-2 text-white drop-shadow-md">
                  <Heart className="w-5 h-5 fill-transparent hover:fill-white transition-all" />
                </button>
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
