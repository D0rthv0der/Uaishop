"use client";

import { useState } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { updateTractor } from "@/app/actions/tractor";
import { postFormData } from "@/lib/publishClient";
import { MAX_VIDEO_BYTES } from "@/lib/video";
import { useRouter } from "next/navigation";
import LocationFields from "@/components/LocationFields";
import VideoFields from "@/components/VideoFields";
import { listingDescription } from "@/lib/listingDescription";
import { listingYear } from "@/lib/listingYear";
import {
  ListingSpecFields,
  type ListingModelSpecs,
} from "@/components/ListingSpecFields";

interface Marca {
  id: string;
  nome: string;
}

type Modelo = ListingModelSpecs;

interface TipoServico {
  id: string;
  nome: string;
}

interface EstadoOption {
  uf: string;
  nome: string;
}

export default function EditTractorForm({
  tractor,
  marcas,
  modelosIniciais,
  brandIdInicial,
  tiposServico,
  estados,
}: {
  tractor: {
    id: string;
    titulo: string;
    preco: number;
    horas_uso: number;
    ano_fabricacao: number | null;
    descricao: string;
    historico_manutencao: string | null;
    tipo_servico_id: string;
    model_id: string;
    cidade: { nome: string; estado_uf: string };
    videos: { id: string; video_url: string }[];
  };
  marcas: Marca[];
  modelosIniciais: Modelo[];
  brandIdInicial: string;
  tiposServico: TipoServico[];
  estados: EstadoOption[];
}) {
  const router = useRouter();
  const [modelos, setModelos] = useState<Modelo[]>(modelosIniciais);
  const [modeloSelecionado, setModeloSelecionado] = useState<Modelo | null>(
    modelosIniciais.find((m) => m.id === tractor.model_id) ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const brandId = e.target.value;
    if (brandId) {
      const fetched = await getModelsByBrand(brandId);
      setModelos(fetched);
      setModeloSelecionado(null);
    } else {
      setModelos([]);
      setModeloSelecionado(null);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("id", tractor.id);
    const videoFile = formData.get("video");
    formData.delete("video");

    if (videoFile instanceof File && videoFile.size > MAX_VIDEO_BYTES) {
      setError("O vídeo pode ter no máximo 60 MB.");
      setLoading(false);
      return;
    }

    try {
      const result = await updateTractor(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
        return;
      }

      if (videoFile instanceof File && videoFile.size > 0) {
        const videoData = new FormData();
        videoData.append("video", videoFile);
        const videoResult = await postFormData<{ error?: string }>(
          `/anuncios/${tractor.id}/video`,
          videoData,
          95_000
        );
        if (videoResult.error) {
          setError(videoResult.error);
          setLoading(false);
          return;
        }
      }

      router.push("/anuncios");
      router.refresh();
    } catch {
      setError("Não foi possível salvar. Se incluiu vídeo, tente um arquivo menor.");
      setLoading(false);
    }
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
            onChange={(e) => {
              setModeloSelecionado(modelos.find((m) => m.id === e.target.value) ?? null);
            }}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            {modelos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} ({m.ano} - {m.potencia}cv)
              </option>
            ))}
          </select>
        </div>

        <ListingSpecFields
          specs={modeloSelecionado}
          defaultAno={
            modeloSelecionado?.id === tractor.model_id
              ? listingYear({
                  ano_fabricacao: tractor.ano_fabricacao,
                  model: { ano: modeloSelecionado.ano },
                })
              : modeloSelecionado?.ano
          }
        />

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

        <LocationFields
          estados={estados}
          defaultUf={tractor.cidade.estado_uf}
          defaultCidade={tractor.cidade.nome}
        />

        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Tipo de serviço *
          </label>
          <select
            name="tipo_servico_id"
            required
            defaultValue={tractor.tipo_servico_id}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            {tiposServico.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="descricao" className="block text-sm font-bold text-earth-800 mb-1">
            Descrição *
          </label>
          <p className="mb-2 text-sm text-earth-500">
            Conte o estado do trator, o que acompanha a venda e o histórico de manutenção
            (revisões, troca de óleo, peças trocadas e quando foram feitas).
          </p>
          <textarea
            id="descricao"
            name="descricao"
            rows={6}
            required
            defaultValue={listingDescription(tractor.descricao, tractor.historico_manutencao)}
            className="w-full rounded-lg border border-earth-300 px-4 py-3"
            placeholder="Ex.: Trator em bom estado, pneus dianteiros novos. Última revisão em março de 2026, óleo e filtros trocados. Acompanha lâmina e conjunto de pesos."
          />
        </div>

        <VideoFields existing={tractor.videos} />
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
