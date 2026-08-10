"use client";

import { useState } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { updateTractor } from "@/app/actions/tractor";
import { useRouter } from "next/navigation";

interface Marca {
  id: string;
  nome: string;
}

interface Modelo {
  id: string;
  nome: string;
  potencia: number;
  ano: number;
}

export default function EditTractorForm({
  tractor,
  marcas,
  modelosIniciais,
  brandIdInicial,
}: {
  tractor: {
    id: string;
    titulo: string;
    preco: number;
    horas_uso: number;
    cidade_estado: string;
    descricao: string;
    historico_manutencao: string | null;
    tipo_servico: string;
    model_id: string;
  };
  marcas: Marca[];
  modelosIniciais: Modelo[];
  brandIdInicial: string;
}) {
  const router = useRouter();
  const [modelos, setModelos] = useState<Modelo[]>(modelosIniciais);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const brandId = e.target.value;
    if (brandId) {
      const fetched = await getModelsByBrand(brandId);
      setModelos(fetched);
    } else {
      setModelos([]);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("id", tractor.id);

    const result = await updateTractor(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }

    router.push("/anuncios");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-md text-sm font-medium border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Título *
          </label>
          <input
            name="titulo"
            required
            defaultValue={tractor.titulo}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Marca *
          </label>
          <select
            required
            defaultValue={brandIdInicial}
            onChange={handleBrandChange}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Modelo *
          </label>
          <select
            name="model_id"
            required
            defaultValue={tractor.model_id}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            {modelos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} ({m.ano} - {m.potencia}cv)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Preço (R$) *
          </label>
          <input
            type="number"
            name="preco"
            required
            min={0}
            step="0.01"
            defaultValue={tractor.preco}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Horas de uso *
          </label>
          <input
            type="number"
            name="horas_uso"
            required
            min={0}
            defaultValue={tractor.horas_uso}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Localização *
          </label>
          <input
            name="cidade_estado"
            required
            defaultValue={tractor.cidade_estado}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Tipo de serviço *
          </label>
          <select
            name="tipo_servico"
            required
            defaultValue={tractor.tipo_servico}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            <option value="Plantio">Plantio</option>
            <option value="Colheita">Colheita</option>
            <option value="Preparo de Solo">Preparo de Solo</option>
            <option value="Transporte">Transporte</option>
            <option value="Pecuária">Pecuária</option>
            <option value="Misto/Outros">Misto / Outros</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Descrição *
          </label>
          <textarea
            name="descricao"
            rows={4}
            required
            defaultValue={tractor.descricao}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Histórico de manutenção
          </label>
          <textarea
            name="historico_manutencao"
            rows={2}
            defaultValue={tractor.historico_manutencao || ""}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 rounded-xl text-white bg-primary-700 hover:bg-primary-800 font-bold disabled:opacity-70"
      >
        {loading ? "Salvando..." : "Salvar alterações"}
      </button>
    </form>
  );
}
