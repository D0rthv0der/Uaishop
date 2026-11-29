"use client";

import { useState } from "react";
import {
  createBrand,
  updateBrand,
  toggleBrandStatus,
  deleteBrand,
} from "@/app/actions/brand";
import { ImagePlus, Pencil, Power, Tag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { PageCard } from "@/components/PageHeader";
import { storeFieldClass, storeLabelClass } from "@/components/storefrontUi";
import { adminLoginPath, isAdminAccessDenied } from "@/lib/adminClient";

type Pais = { id: string; nome: string };
type Marca = {
  id: string;
  nome: string;
  logo_url: string | null;
  is_active: boolean;
  paises: { pais_id: string; pais: Pais }[];
};

const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const btnPrimary =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-primary-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-800 disabled:opacity-70 lg:flex-none";
const btnGhost =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-earth-300 bg-white px-4 py-2.5 text-sm font-semibold text-earth-700 hover:bg-earth-50 lg:flex-none";
const btnDanger =
  "inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 disabled:opacity-70 lg:flex-none";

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
  const [currentLogo, setCurrentLogo] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function clearLogoPreview(next: string | null) {
    setLogoPreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return next;
    });
  }

  function handleEdit(marca: Marca) {
    setEditingId(marca.id);
    setNome(marca.nome);
    setPaisIds(marca.paises.map((p) => p.pais_id));
    setCurrentLogo(marca.logo_url);
    setLogoFile(null);
    clearLogoPreview(null);
    setRemoveLogo(false);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleCancel() {
    setEditingId(null);
    setNome("");
    setPaisIds([]);
    setCurrentLogo(null);
    setLogoFile(null);
    clearLogoPreview(null);
    setRemoveLogo(false);
    setError(null);
  }

  function handleLogoChange(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_LOGO_BYTES) {
      setError("A imagem deve ter no máximo 2 MB.");
      return;
    }
    setError(null);
    setLogoFile(file);
    setRemoveLogo(false);
    clearLogoPreview(URL.createObjectURL(file));
  }

  function handleRemoveLogo() {
    setLogoFile(null);
    clearLogoPreview(null);
    setRemoveLogo(true);
  }

  function togglePais(id: string) {
    setPaisIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData();
    formData.append("nome", nome);
    paisIds.forEach((id) => formData.append("pais_id", id));
    if (logoFile) formData.append("logo", logoFile);
    if (removeLogo) formData.append("remove_logo", "true");

    try {
      const result = editingId
        ? await updateBrand(editingId, formData)
        : await createBrand(formData);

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
      console.error("[uaishop] salvar marca", error);
      setError("Não foi possível salvar a marca.");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggle(marca: Marca) {
    setLoadingId(marca.id);
    setError(null);
    try {
      const result = await toggleBrandStatus(marca.id, marca.is_active);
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
      console.error("[uaishop] alternar marca", error);
      setError("Não foi possível alterar o status da marca.");
    } finally {
      setLoadingId(null);
    }
  }

  async function handleDelete(marca: Marca) {
    if (!confirm("Tem certeza que deseja excluir esta marca?")) return;
    setLoadingId(marca.id);
    try {
      const result = await deleteBrand(marca.id);
      if (result?.error) {
        if (isAdminAccessDenied(result.error)) {
          window.location.assign(adminLoginPath());
          return;
        }
        setError(result.error);
      }
      router.refresh();
    } catch (error) {
      console.error("[uaishop] excluir marca", error);
      setError("Não foi possível excluir a marca.");
    } finally {
      setLoadingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageCard>
        <h2 className="text-lg font-bold text-earth-900">
          {editingId ? "Editar marca" : "Nova marca"}
        </h2>
        {error && (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label htmlFor="nome" className={storeLabelClass}>
              Nome
            </label>
            <input
              type="text"
              id="nome"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
              className={storeFieldClass}
              placeholder="Ex: John Deere"
            />
          </div>
          <div>
            <p className={storeLabelClass}>Imagem</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-earth-100 bg-earth-50">
                {logoPreview ? (
                  <img src={logoPreview} alt="" className="h-12 w-12 object-contain" />
                ) : (
                  <BrandLogo
                    nome={nome || "Marca"}
                    src={removeLogo ? null : currentLogo}
                    className="h-12 w-12"
                  />
                )}
              </div>
              <div className="flex flex-col items-start gap-2">
                <label className={`${btnGhost} cursor-pointer`}>
                  <ImagePlus className="mr-1.5 h-4 w-4" />
                  {editingId ? "Trocar imagem" : "Enviar imagem"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      handleLogoChange(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                {(logoPreview || (currentLogo && !removeLogo)) && (
                  <button type="button" onClick={handleRemoveLogo} className={btnGhost}>
                    Remover imagem
                  </button>
                )}
                <p className="text-xs text-earth-500">JPG, PNG, WEBP ou GIF. Até 2 MB.</p>
              </div>
            </div>
          </div>
          <div>
            <p className={storeLabelClass}>Países de origem</p>
            <div className="flex flex-wrap gap-2">
              {paises.map((pais) => {
                const selected = paisIds.includes(pais.id);
                return (
                  <label
                    key={pais.id}
                    className={`inline-flex min-h-11 cursor-pointer items-center rounded-lg border px-3 py-2 text-sm font-bold ${
                      selected
                        ? "border-primary-700 bg-primary-50 text-primary-800"
                        : "border-earth-200 bg-white text-earth-700 hover:bg-earth-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="sr-only"
                      checked={selected}
                      onChange={() => togglePais(pais.id)}
                    />
                    {pais.nome}
                  </label>
                );
              })}
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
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
                  : "Cadastrar marca"}
            </button>
          </div>
        </form>
      </PageCard>

      {marcas.length === 0 ? (
        <div className="rounded-xl border border-earth-200 bg-white py-20 text-center shadow-sm">
          <Tag className="mx-auto mb-4 h-16 w-16 text-earth-300" />
          <h3 className="text-lg font-bold text-earth-900">Nenhuma marca cadastrada</h3>
          <p className="mt-2 text-earth-500">Cadastre a primeira marca no formulário acima.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {marcas.map((marca) => (
            <article
              key={marca.id}
              className="flex flex-col gap-4 rounded-xl border border-earth-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center"
            >
              <div className="flex min-w-0 flex-grow items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-earth-100 bg-earth-50">
                  <BrandLogo nome={marca.nome} src={marca.logo_url} className="h-10 w-10" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold text-earth-900">{marca.nome}</h3>
                    <span
                      className={`rounded px-2 py-1 text-xs font-bold ${
                        marca.is_active
                          ? "bg-primary-50 text-primary-800"
                          : "bg-earth-100 text-earth-600"
                      }`}
                    >
                      {marca.is_active ? "Ativo" : "Inativo"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-earth-500">
                    {marca.paises.length > 0
                      ? marca.paises.map((p) => p.pais.nome).join(", ")
                      : "Sem país de origem"}
                  </p>
                </div>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row lg:min-w-[280px] lg:flex-col">
                <button
                  type="button"
                  onClick={() => handleEdit(marca)}
                  className={btnGhost}
                >
                  <Pencil className="mr-1.5 h-4 w-4" />
                  Editar
                </button>
                <button
                  type="button"
                  disabled={loadingId === marca.id}
                  onClick={() => void handleToggle(marca)}
                  className={
                    marca.is_active
                      ? btnDanger
                      : `${btnGhost} text-primary-800`
                  }
                >
                  <Power className="mr-1.5 h-4 w-4" />
                  {marca.is_active ? "Desativar" : "Ativar"}
                </button>
                <button
                  type="button"
                  disabled={loadingId === marca.id}
                  onClick={() => void handleDelete(marca)}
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
