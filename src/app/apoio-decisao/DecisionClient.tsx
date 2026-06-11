"use client";

import { useState } from "react";
import Link from "next/link";

export default function DecisionClient({ tractors }: { tractors: any[] }) {
  const [tamanho, setTamanho] = useState("");
  const [cultura, setCultura] = useState("");
  const [recommended, setRecommended] = useState<any[] | null>(null);

  const handleRecommend = () => {
    if (!tamanho || !cultura) {
      alert("Por favor, preencha todos os campos.");
      return;
    }

    let minPotencia = 0;
    let maxPotencia = 500;

    // Regras de negócio simplificadas para Apoio à Decisão
    if (tamanho === "pequena") { // Até 50ha
      maxPotencia = 80;
    } else if (tamanho === "media") { // 51 a 200ha
      minPotencia = 75;
      maxPotencia = 130;
    } else if (tamanho === "grande") { // Acima de 200ha
      minPotencia = 120;
    }

    if (cultura === "hortifruti" || cultura === "cafe") {
      maxPotencia = Math.min(maxPotencia, 85);
    } else if (cultura === "graos") {
      minPotencia = Math.max(minPotencia, 100);
    }

    const filtered = tractors.filter(t => 
      t.model.potencia >= minPotencia && t.model.potencia <= maxPotencia
    );

    setRecommended(filtered);
  };

  return (
    <div className="space-y-8">
      {/* Formulário */}
      <div className="bg-white p-6 rounded-lg shadow-sm border border-earth-200">
        <h2 className="text-xl font-bold text-earth-800 mb-6">Fale sobre o seu perfil</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-earth-700 mb-2">Qual o tamanho da sua propriedade?</label>
            <select
              value={tamanho}
              onChange={(e) => setTamanho(e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">Selecione...</option>
              <option value="pequena">Pequena (Até 50 hectares)</option>
              <option value="media">Média (51 a 200 hectares)</option>
              <option value="grande">Grande (Acima de 200 hectares)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-earth-700 mb-2">Qual a cultura principal?</label>
            <select
              value={cultura}
              onChange={(e) => setCultura(e.target.value)}
              className="w-full px-3 py-2 border border-earth-300 rounded-md shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500"
            >
              <option value="">Selecione...</option>
              <option value="hortifruti">Hortifruti / Olericultura</option>
              <option value="cafe">Café / Culturas Perenes</option>
              <option value="graos">Grãos (Soja, Milho, etc)</option>
              <option value="pecuaria">Pecuária / Pastagem</option>
              <option value="misto">Misto / Outros</option>
            </select>
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={handleRecommend}
            className="bg-accent-500 hover:bg-accent-600 text-white font-bold py-3 px-6 rounded-md transition-colors"
          >
            Obter Recomendações
          </button>
        </div>
      </div>

      {/* Resultados */}
      {recommended !== null && (
        <div>
          <h2 className="text-2xl font-bold text-earth-900 mb-4">Tratores Recomendados ({recommended.length})</h2>
          
          {recommended.length === 0 ? (
            <div className="bg-white p-8 rounded-lg shadow-sm border border-earth-200 text-center">
              <p className="text-earth-600">Nenhum trator atual no catálogo atende perfeitamente a esse perfil.</p>
              <p className="text-sm mt-2 text-earth-500">Tente ajustar as opções ou volte mais tarde quando houver novos anúncios.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {recommended.map((tractor) => (
                <div key={tractor.id} className="bg-white rounded-lg shadow-sm border border-primary-200 overflow-hidden flex flex-col ring-1 ring-primary-500">
                  <div className="h-48 bg-earth-200 relative">
                    {tractor.images.length > 0 ? (
                      <img src={tractor.images[0].image_url} alt={tractor.titulo} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex items-center justify-center h-full text-earth-400">Sem imagem</div>
                    )}
                    <div className="absolute top-2 left-2 bg-accent-500 text-white px-2 py-1 text-xs font-bold rounded flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                      </svg>
                      Recomendado
                    </div>
                  </div>
                  
                  <div className="p-4 flex-grow flex flex-col">
                    <div className="text-xs font-medium text-earth-500 mb-1">{tractor.model.brand.nome}</div>
                    <h3 className="text-lg font-bold text-earth-900 mb-2">{tractor.titulo}</h3>
                    <div className="text-xl font-extrabold text-primary-700 mb-3">
                      {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(tractor.preco)}
                    </div>
                    <div className="text-sm text-earth-600 mb-4 flex-grow">
                      Potência ideal identificada: <span className="font-bold text-earth-900">{tractor.model.potencia}cv</span>
                    </div>
                    <Link href={`/anuncios/${tractor.id}`} className="mt-auto block w-full text-center bg-primary-700 hover:bg-primary-800 text-white font-medium py-2 rounded-md transition-colors">
                      Ver Trator
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
