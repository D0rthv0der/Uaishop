"use client";

import { useRef, useState } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { updateTractor } from "@/app/actions/tractor";
import { compressImage } from "@/lib/compressImage";
import { postFormData } from "@/lib/publishClient";
import { validateVideoFile } from "@/lib/video";
import { useRouter } from "next/navigation";
import LocationFields from "@/components/LocationFields";
import {
  ListingMediaField,
  type ListingMediaFieldHandle,
} from "@/components/ListingMediaField";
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
  is_active?: boolean;
}

type Modelo = ListingModelSpecs & { is_active?: boolean };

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
  modeloAtual,
  brandIdInicial,
  marcaAtualInativa = false,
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
  modeloAtual: Modelo;
  brandIdInicial: string;
  marcaAtualInativa?: boolean;
  tiposServico: TipoServico[];
  estados: EstadoOption[];
}) {
  const router = useRouter();
  const photosRef = useRef<ListingMediaFieldHandle>(null);
  const [brandId, setBrandId] = useState(brandIdInicial);
  const [modelos, setModelos] = useState<Modelo[]>(modelosIniciais);
  const [modelId, setModelId] = useState(tractor.model_id);
  const [modeloSelecionado, setModeloSelecionado] = useState<Modelo | null>(
    modelosIniciais.find((m) => m.id === tractor.model_id) ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function modelsForBrand(nextBrandId: string, fetched: Modelo[]) {
    if (nextBrandId !== brandIdInicial) return fetched;
    if (fetched.some((item) => item.id === modeloAtual.id)) return fetched;
    return [modeloAtual, ...fetched];
  }

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const nextBrandId = e.target.value;
    setBrandId(nextBrandId);
    setModelId("");
    setModeloSelecionado(null);
    setError("");
    if (!nextBrandId) {
      setModelos([]);
      return;
    }
    try {
      const fetched = await getModelsByBrand(nextBrandId);
      setModelos(modelsForBrand(nextBrandId, fetched));
    } catch {
      setModelos(modelsForBrand(nextBrandId, []));
      setError("Não foi possível carregar os modelos desta marca.");
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.set("id", tractor.id);
    const media = photosRef.current?.getSnapshot();
    if (media?.checking) {
      setError("Aguarde a verificação dos arquivos antes de salvar.");
      setLoading(false);
      return;
    }
    if (media && media.photos.length === 1) {
      setError("Envie no mínimo 2 fotos para substituir as atuais.");
      setLoading(false);
      return;
    }
    if (media && media.photos.length >= 2) {
      const compressed = await Promise.all(media.photos.map(compressImage));
      compressed.forEach((file) => formData.append("fotos", file));
    }
    const videoFile = formData.get("video");
    formData.delete("video");

    if (videoFile instanceof File && videoFile.size > 0) {
      const videoCheck = await validateVideoFile(videoFile);
      if ("error" in videoCheck) {
        setError(videoCheck.error);
        setLoading(false);
        return;
      }
    }

    try {
      const result = await updateTractor(formData);
      if (result && "error" in result) {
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
            value={brandId}
            onChange={handleBrandChange}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            {marcas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.is_active === false ? `${m.nome} (desativada)` : m.nome}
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
            value={modelId}
            onChange={(e) => {
              setModelId(e.target.value);
              setModeloSelecionado(modelos.find((m) => m.id === e.target.value) ?? null);
            }}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg"
          >
            <option value="">Selecione o modelo</option>
            {modelos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome} ({m.ano} - {m.potencia}cv)
                {m.is_active === false ? " — desativado" : ""}
              </option>
            ))}
          </select>
          {((brandId === brandIdInicial && marcaAtualInativa) ||
            modelos.find((item) => item.id === modelId)?.is_active === false) && (
            <p className="mt-2 text-sm text-earth-600">
              A marca ou o modelo está desativado. Você pode atualizar o anúncio. Ele só volta ao catálogo com uma marca e um modelo ativos.
            </p>
          )}
        </div>

        <ListingSpecFields
          specs={modeloSelecionado}
          defaultAno={
            modeloSelecionado
              ? modeloSelecionado.id === tractor.model_id
                ? listingYear({
                    ano_fabricacao: tractor.ano_fabricacao,
                    model: { ano: modeloSelecionado.ano },
                  })
                : modeloSelecionado.ano
              : (tractor.ano_fabricacao ?? undefined)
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
            Conte o estado do trator e o que acompanha a venda.
          </p>
          <textarea
            id="descricao"
            name="descricao"
            rows={6}
            required
            defaultValue={listingDescription(tractor.descricao, tractor.historico_manutencao)}
            className="w-full rounded-lg border border-earth-300 px-4 py-3"
            placeholder="Ex.: Trator em bom estado, pneus dianteiros novos. Acompanha lâmina e conjunto de pesos."
          />
        </div>

        <ListingMediaField
          ref={photosRef}
          photosOnly
          verifyDuplicates
          exceptTractorId={tractor.id}
          label="Substituir fotos"
          hint="Opcional. Envie no mínimo 2 fotos novas para trocar as que já estão no anúncio. Se deixar vazio, as fotos atuais permanecem."
          onError={setError}
        />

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
