"use client";

import { useState } from "react";
import { createModel, updateModel, toggleModelStatus, deleteModel } from "@/app/actions/model";
import { Pencil, Power, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function ModelosClient({ marcas, modelos, paises }: { marcas: any[], modelos: any[], paises: { id: string; nome: string }[] }) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    brand_id: "",
    nome: "",
    ano: "",
    potencia: "",
    tracao: "",
    transmissao: "",
    pais_id: "",
    combustivel: "Diesel"
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleEdit(modelo: any) {
    setEditingId(modelo.id);
    setFormData({
      brand_id: modelo.brand_id,
      nome: modelo.nome,
      ano: modelo.ano.toString(),
      potencia: modelo.potencia.toString(),
      tracao: modelo.tracao,
      transmissao: modelo.transmissao,
      pais_id: modelo.pais_id,
      combustivel: modelo.combustivel
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancel() {
    setEditingId(null);
    setError(null);
    setFormData({
      brand_id: "",
      nome: "",
      ano: "",
      potencia: "",
      tracao: "",
      transmissao: "",
      pais_id: "",
      combustivel: "Diesel"
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value);
    });

    let result;
    if (editingId) {
      result = await updateModel(editingId, data);
    } else {
      result = await createModel(data);
    }

    if (result && result.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    handleCancel();
    setLoading(false);
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-earth-900 mb-2">
        Modelos
      </h1>
      <p className="text-earth-500 mb-8">Cadastre os modelos de cada marca.</p>
      
      <div className="bg-earth-50 p-6 rounded-xl border border-earth-200 mb-8">
        <h2 className="text-lg font-bold text-earth-800 mb-4">
          {editingId ? "Editar Modelo" : "Novo Modelo"}
        </h2>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md border border-red-200 text-sm font-bold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          
          <div>
            <label htmlFor="brand_id" className="block text-sm font-bold text-earth-700 mb-1">Marca *</label>
            <select
              id="brand_id" name="brand_id" required
              value={formData.brand_id} onChange={handleChange}
              className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white"
            >
              <option value="">Selecione a Marca</option>
              {marcas.map((marca) => (
                <option key={marca.id} value={marca.id}>{marca.nome}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="nome" className="block text-sm font-bold text-earth-700 mb-1">Nome do Modelo *</label>
            <input type="text" id="nome" name="nome" value={formData.nome} onChange={handleChange} required className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm sm:text-sm" placeholder="Ex: 5075E" />
          </div>

          <div>
            <label htmlFor="ano" className="block text-sm font-bold text-earth-700 mb-1">Ano *</label>
            <input type="number" id="ano" name="ano" value={formData.ano} onChange={handleChange} required min="1900" max="2100" className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm sm:text-sm" placeholder="Ex: 2023" />
          </div>

          <div>
            <label htmlFor="potencia" className="block text-sm font-bold text-earth-700 mb-1">Potência (cv) *</label>
            <input type="number" id="potencia" name="potencia" value={formData.potencia} onChange={handleChange} required min="1" step="0.1" className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm sm:text-sm" placeholder="Ex: 75" />
          </div>

          <div>
            <label htmlFor="tracao" className="block text-sm font-bold text-earth-700 mb-1">Tração *</label>
            <select id="tracao" name="tracao" value={formData.tracao} onChange={handleChange} required className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm bg-white sm:text-sm">
              <option value="">Selecione</option>
              <option value="4x2">4x2</option>
              <option value="4x4">4x4</option>
              <option value="Esteira">Esteira</option>
            </select>
          </div>

          <div>
            <label htmlFor="transmissao" className="block text-sm font-bold text-earth-700 mb-1">Transmissão *</label>
            <input type="text" id="transmissao" name="transmissao" value={formData.transmissao} onChange={handleChange} required className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm sm:text-sm" placeholder="Ex: Sincronizada" />
          </div>

          <div>
            <label htmlFor="pais_id" className="block text-sm font-bold text-earth-700 mb-1">País de fabricação *</label>
            <select id="pais_id" name="pais_id" value={formData.pais_id} onChange={handleChange} required className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm bg-white sm:text-sm">
              <option value="">Selecione</option>
              {paises.map((p) => (
                <option key={p.id} value={p.id}>{p.nome}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="combustivel" className="block text-sm font-bold text-earth-700 mb-1">Combustível *</label>
            <input type="text" id="combustivel" name="combustivel" value={formData.combustivel} onChange={handleChange} required className="block w-full px-3 py-2.5 border border-earth-300 rounded-lg shadow-sm sm:text-sm" placeholder="Ex: Diesel" />
          </div>

          <div className="flex gap-2 w-full pt-2 md:pt-0">
            {editingId && (
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 px-4 py-2.5 border border-earth-300 text-earth-700 rounded-lg text-sm font-bold hover:bg-earth-100 transition-colors"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-primary-700 hover:bg-primary-800 text-white px-4 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-70 h-[42px]"
            >
              {loading ? "Salvando..." : editingId ? "Salvar Alterações" : "Cadastrar"}
            </button>
          </div>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-earth-200">
          <thead className="bg-earth-50">
            <tr>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">Marca/Modelo</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">Ano/Potência</th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">Status</th>
              <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-earth-500 uppercase tracking-wider">Ações</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-earth-100">
            {modelos.map((modelo) => (
              <tr key={modelo.id} className="hover:bg-earth-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-earth-900">
                  {modelo.brand.nome} {modelo.nome}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-earth-600">
                  {modelo.ano} / {modelo.potencia}cv
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 inline-flex text-xs font-bold rounded-full ${modelo.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {modelo.is_active ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                  <button 
                    onClick={() => handleEdit(modelo)}
                    className="text-earth-600 hover:text-earth-900 inline-flex items-center gap-1"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" /> <span className="hidden sm:inline">Editar</span>
                  </button>
                  
                  <button 
                    onClick={() => toggleModelStatus(modelo.id, modelo.is_active)}
                    className={`${modelo.is_active ? 'text-accent-600 hover:text-accent-700' : 'text-primary-600 hover:text-primary-700'} inline-flex items-center gap-1`}
                    title={modelo.is_active ? "Desativar" : "Ativar"}
                  >
                    <Power className="w-4 h-4" /> <span className="hidden sm:inline">{modelo.is_active ? "Desativar" : "Ativar"}</span>
                  </button>

                  <button 
                    onClick={() => {
                      if(confirm("Tem certeza que deseja excluir este modelo?")) {
                        deleteModel(modelo.id);
                      }
                    }}
                    className="text-red-600 hover:text-red-800 inline-flex items-center gap-1"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" /> <span className="hidden sm:inline">Excluir</span>
                  </button>
                </td>
              </tr>
            ))}
            {modelos.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-sm font-medium text-earth-500">
                  Nenhum modelo cadastrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
