"use client";

import { useState } from "react";
import { createBrand, updateBrand, toggleBrandStatus, deleteBrand } from "@/app/actions/brand";
import { Pencil, Power, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

type Pais = { id: string; nome: string };
type Marca = {
  id: string;
  nome: string;
  is_active: boolean;
  paises: { pais_id: string; pais: Pais }[];
};

export default function MarcasClient({
  marcas,
  paises,
}: {
  marcas: Marca[];
  paises: Pais[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState("");
  const [paisIds, setPaisIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  function handleEdit(marca: Marca) {
    setEditingId(marca.id);
    setNome(marca.nome);
    setPaisIds(marca.paises.map((p) => p.pais_id));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancel() {
    setEditingId(null);
    setNome("");
    setPaisIds([]);
  }

  function togglePais(id: string) {
    setPaisIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData();
    formData.append("nome", nome);
    paisIds.forEach((id) => formData.append("pais_id", id));

    if (editingId) {
      await updateBrand(editingId, formData);
    } else {
      await createBrand(formData);
    }

    setEditingId(null);
    setNome("");
    setPaisIds([]);
    setLoading(false);
    router.refresh();
  }

  return (
    <div>
      <h1 className="text-2xl sm:text-3xl font-extrabold text-earth-900 mb-2">
        Marcas
      </h1>
      <p className="text-earth-500 mb-8">Cadastre as marcas dos tratores.</p>
      
      <div className="bg-earth-50 p-6 rounded-xl border border-earth-200 mb-8">
        <h2 className="text-lg font-bold text-earth-800 mb-4">
          {editingId ? "Editar Marca" : "Nova Marca"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col md:flex-row gap-4 items-end">
            <div className="flex-1 w-full">
              <label htmlFor="nome" className="block text-sm font-bold text-earth-700 mb-1">Nome *</label>
              <input
                type="text"
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
                className="block w-full px-4 py-2.5 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
                placeholder="Ex: John Deere"
              />
            </div>
            <div className="flex gap-2 w-full md:w-auto">
              {editingId && (
                <button
                  type="button"
                  onClick={handleCancel}
                  className="flex-1 md:flex-none px-4 py-2.5 border border-earth-300 text-earth-700 rounded-lg text-sm font-bold hover:bg-earth-100 transition-colors"
                >
                  Cancelar
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className="flex-1 md:flex-none bg-primary-700 hover:bg-primary-800 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-colors disabled:opacity-70"
              >
                {loading ? "Salvando..." : editingId ? "Salvar Alterações" : "Cadastrar"}
              </button>
            </div>
          </div>
          <div>
            <p className="block text-sm font-bold text-earth-700 mb-2">Países de origem</p>
            <div className="flex flex-wrap gap-2">
              {paises.map((pais) => (
                <label
                  key={pais.id}
                  className={`px-3 py-1.5 rounded-full border text-sm cursor-pointer ${
                    paisIds.includes(pais.id)
                      ? "bg-primary-700 text-white border-primary-700"
                      : "bg-white text-earth-700 border-earth-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={paisIds.includes(pais.id)}
                    onChange={() => togglePais(pais.id)}
                  />
                  {pais.nome}
                </label>
              ))}
            </div>
          </div>
        </form>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-earth-200">
          <thead className="bg-earth-50">
            <tr>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">
                Marca
              </th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">
                Países de Origem
              </th>
              <th scope="col" className="px-6 py-4 text-left text-xs font-bold text-earth-500 uppercase tracking-wider">
                Status
              </th>
              <th scope="col" className="px-6 py-4 text-right text-xs font-bold text-earth-500 uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-earth-100">
            {marcas.map((marca) => (
              <tr key={marca.id} className="hover:bg-earth-50/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-earth-900">
                  {marca.nome}
                </td>
                <td className="px-6 py-4 text-sm font-medium text-earth-600">
                  {marca.paises.length > 0
                    ? marca.paises.map((p) => p.pais.nome).join(", ")
                    : "-"}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className={`px-3 py-1 inline-flex text-xs font-bold rounded-full ${marca.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {marca.is_active ? "Ativo" : "Inativo"}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3">
                  <button 
                    onClick={() => handleEdit(marca)}
                    className="text-earth-600 hover:text-earth-900 inline-flex items-center gap-1"
                    title="Editar"
                  >
                    <Pencil className="w-4 h-4" /> <span className="hidden sm:inline">Editar</span>
                  </button>
                  
                  <button 
                    onClick={() => toggleBrandStatus(marca.id, marca.is_active)}
                    className={`${marca.is_active ? 'text-accent-600 hover:text-accent-700' : 'text-primary-600 hover:text-primary-700'} inline-flex items-center gap-1`}
                    title={marca.is_active ? "Desativar" : "Ativar"}
                  >
                    <Power className="w-4 h-4" /> <span className="hidden sm:inline">{marca.is_active ? "Desativar" : "Ativar"}</span>
                  </button>

                  <button 
                    onClick={() => {
                      if(confirm("Tem certeza que deseja excluir esta marca?")) {
                        deleteBrand(marca.id);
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
            {marcas.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-8 text-center text-sm font-medium text-earth-500">
                  Nenhuma marca cadastrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
