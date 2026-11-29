"use client";

import { useState } from "react";
import {
  createModel,
  updateModel,
  toggleModelStatus,
  deleteModel,
} from "@/app/actions/model";
import { Layers, Pencil, Power, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { PageCard } from "@/components/PageHeader";
import { storeFieldClass, storeLabelClass } from "@/components/storefrontUi";
import { adminLoginPath, isAdminAccessDenied } from "@/lib/adminClient";

type Pais = { id: string; nome: string };
type Marca = { id: string; nome: string };
type Modelo = {
  id: string;
  brand_id: string;
  nome: string;
  ano: number;
  potencia: number;
  tracao: string;
  transmissao: string;
  pais_id: string;
  combustivel: string;
  is_active: boolean;
  brand: { nome: string };
  pais: { nome: string };
};

const emptyForm = {
  brand_id: "",
  nome: "",
  ano: "",
  potencia: "",
  tracao: "",
  transmissao: "",
  pais_id: "",
  combustivel: "Diesel",
};

const btnPrimary =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-70 lg:flex-none";
const btnGhost =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-earth-300 bg-white px-4 py-2.5 text-sm font-semibold text-earth-700 hover:bg-earth-50 lg:flex-none";
const btnDanger =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-70 lg:flex-none";

export default function ModelosClient({
  marcas,
  modelos,
  paises,
}: {
  marcas: Marca[];
  modelos: Modelo[];
  paises: Pais[];
}) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  function handleEdit(modelo: Modelo) {
    setEditingId(modelo.id);
    setError(null);
    setFormData({
      brand_id: modelo.brand_id,
      nome: modelo.nome,
      ano: modelo.ano.toString(),
      potencia: modelo.potencia.toString(),
      tracao: modelo.tracao,
      transmissao: modelo.transmissao,
      pais_id: modelo.pais_id,
      combustivel: modelo.combustivel,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancel() {
    setEditingId(null);
    setError(null);
    setFormData(emptyForm);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      data.append(key, value);
    });

    try {
      const result = editingId
        ? await updateModel(editingId, data)
        : await createModel(data);

      if (result?.error) {
        if (isAdminAccessDenied(result.error)) {
          window.location.assign(adminLoginPath());
          return;
        }
        setError(result.error);
        return;
      }

      handleCancel();
      router.refresh();
    } catch (error) {
      console.error("[uaishop] salvar modelo", error);
      setError("Não foi possível salvar o modelo.");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle(modelo: Modelo) {
    setLoadingId(modelo.id);
    setError(null);
    try {
      const result = await toggleModelStatus(modelo.id, modelo.is_active);
      if (result?.error) {
        if (isAdminAccessDenied(result.error)) {
          window.location.assign(adminLoginPath());
          return;
        }
        setError(result.error);
        return;
      }
      router.refresh();
    } catch (error) {
      console.error("[uaishop] alternar modelo", error);
      setError("Não foi possível alterar o status do modelo.");
    } finally {
      setLoadingId(null);
    }
  }

  async function handleDelete(modelo: Modelo) {
    if (!confirm("Tem certeza que deseja excluir este modelo?")) return;
    setLoadingId(modelo.id);
    try {
      const result = await deleteModel(modelo.id);
      if (result?.error) {
        if (isAdminAccessDenied(result.error)) {
          window.location.assign(adminLoginPath());
          return;
        }
        setError(result.error);
      }
      router.refresh();
    } catch (error) {
      console.error("[uaishop] excluir modelo", error);
      setError("Não foi possível excluir o modelo.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageCard>
        <h2 className="text-lg font-bold text-earth-900">
          {editingId ? "Editar modelo" : "Novo modelo"}
        </h2>
        {error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div>
            <label htmlFor="brand_id" className={storeLabelClass}>
              Marca
            </label>
            <select
              id="brand_id"
              name="brand_id"
              required
              value={formData.brand_id}
              onChange={handleChange}
              className={storeFieldClass}
            >
              <option value="">Selecione a marca</option>
              {marcas.map((marca) => (
                <option key={marca.id} value={marca.id}>
                  {marca.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="nome" className={storeLabelClass}>
              Nome do modelo
            </label>
            <input
              type="text"
              id="nome"
              name="nome"
              value={formData.nome}
              onChange={handleChange}
              required
              className={storeFieldClass}
              placeholder="Ex: 5075E"
            />
          </div>
          <div>
            <label htmlFor="ano" className={storeLabelClass}>
              Ano
            </label>
            <input
              type="number"
              id="ano"
              name="ano"
              value={formData.ano}
              onChange={handleChange}
              required
              min={1900}
              max={2100}
              className={storeFieldClass}
              placeholder="Ex: 2023"
            />
          </div>
          <div>
            <label htmlFor="potencia" className={storeLabelClass}>
              Potência (cv)
            </label>
            <input
              type="number"
              id="potencia"
              name="potencia"
              value={formData.potencia}
              onChange={handleChange}
              required
              min={1}
              step={0.1}
              className={storeFieldClass}
              placeholder="Ex: 75"
            />
          </div>
          <div>
            <label htmlFor="tracao" className={storeLabelClass}>
              Tração
            </label>
            <select
              id="tracao"
              name="tracao"
              value={formData.tracao}
              onChange={handleChange}
              required
              className={storeFieldClass}
            >
              <option value="">Selecione</option>
              <option value="4x2">4x2</option>
              <option value="4x4">4x4</option>
              <option value="Esteira">Esteira</option>
            </select>
          </div>
          <div>
            <label htmlFor="transmissao" className={storeLabelClass}>
              Transmissão
            </label>
            <input
              type="text"
              id="transmissao"
              name="transmissao"
              value={formData.transmissao}
              onChange={handleChange}
              required
              className={storeFieldClass}
              placeholder="Ex: Sincronizada"
            />
          </div>
          <div>
            <label htmlFor="pais_id" className={storeLabelClass}>
              País de fabricação
            </label>
            <select
              id="pais_id"
              name="pais_id"
              value={formData.pais_id}
              onChange={handleChange}
              required
              className={storeFieldClass}
            >
              <option value="">Selecione</option>
              {paises.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="combustivel" className={storeLabelClass}>
              Combustível
            </label>
            <input
              type="text"
              id="combustivel"
              name="combustivel"
              value={formData.combustivel}
              onChange={handleChange}
              required
              className={storeFieldClass}
              placeholder="Ex: Diesel"
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-end lg:col-span-1">
            {editingId && (
              <button type="button" onClick={handleCancel} className={btnGhost}>
                Cancelar
              </button>
            )}
            <button type="submit" disabled={loading} className={btnPrimary}>
              {loading
                ? "Salvando..."
                : editingId
                  ? "Salvar alterações"
                  : "Cadastrar modelo"}
            </button>
          </div>
        </form>
      </PageCard>

      {modelos.length === 0 ? (
        <div className="rounded-xl border border-earth-200 bg-white py-20 text-center shadow-sm">
          <Layers className="mx-auto mb-4 h-16 w-16 text-earth-300" />
          <h3 className="text-lg font-bold text-earth-900">Nenhum modelo cadastrado</h3>
          <p className="mt-2 text-earth-500">Cadastre o primeiro modelo no formulário acima.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {modelos.map((modelo) => (
            <article
              key={modelo.id}
              className="flex flex-col gap-4 rounded-xl border border-earth-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center"
            >
              <div className="min-w-0 flex-grow">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-earth-400">
                    {modelo.brand.nome}
                  </p>
                  <span
                    className={`rounded px-2 py-1 text-xs font-bold ${
                      modelo.is_active
                        ? "bg-primary-50 text-primary-800"
                        : "bg-earth-100 text-earth-600"
                    }`}
                  >
                    {modelo.is_active ? "Ativo" : "Inativo"}
                  </span>
                </div>
                <h3 className="mt-1 text-lg font-bold text-earth-900">
                  {modelo.nome}
                </h3>
                <p className="mt-1 text-sm text-earth-500">
                  {modelo.ano} · {modelo.potencia} cv · {modelo.tracao} ·{" "}
                  {modelo.transmissao} · {modelo.combustivel} · {modelo.pais.nome}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row lg:min-w-[280px] lg:flex-col">
                <button
                  type="button"
                  onClick={() => handleEdit(modelo)}
                  className={btnGhost}
                >
                  <Pencil className="mr-1.5 h-4 w-4" />
                  Editar
                </button>
                <button
                  type="button"
                  disabled={loadingId === modelo.id}
                  onClick={() => void handleToggle(modelo)}
                  className={
                    modelo.is_active
                      ? btnDanger
                      : `${btnGhost} text-primary-800`
                  }
                >
                  <Power className="mr-1.5 h-4 w-4" />
                  {modelo.is_active ? "Desativar" : "Ativar"}
                </button>
                <button
                  type="button"
                  disabled={loadingId === modelo.id}
                  onClick={() => void handleDelete(modelo)}
                  className={btnDanger}
                >
                  <Trash2 className="mr-1.5 h-4 w-4" />
                  Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
