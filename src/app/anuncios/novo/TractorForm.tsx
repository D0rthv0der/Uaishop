"use client";

import { useRef, useState } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { compressImage } from "@/lib/compressImage";
import { postFormData } from "@/lib/publishClient";
import { validateVideoFile } from "@/lib/video";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { isAuthRequiredMessage } from "@/lib/loginPath";
import LocationFields from "@/components/LocationFields";
import { LegalModal } from "@/components/LegalModal";
import {
  ListingSpecFields,
  type ListingModelSpecs,
} from "@/components/ListingSpecFields";
import {
  ListingMediaField,
  type ListingMediaFieldHandle,
} from "@/components/ListingMediaField";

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

async function uploadOptionalVideo(tractorId: string, file: File | null) {
  if (!(file instanceof File) || file.size === 0) return { ok: true as const };
  const check = await validateVideoFile(file);
  if ("error" in check) return check;
  const videoData = new FormData();
  videoData.append("video", file);
  const videoResult = await postFormData<{ error?: string }>(
    `/anuncios/${tractorId}/video`,
    videoData,
    95_000
  );
  if (videoResult.error) return { error: videoResult.error };
  return { ok: true as const };
}

export default function TractorForm({
  marcas,
  tiposServico,
  estados,
}: {
  marcas: Marca[];
  tiposServico: TipoServico[];
  estados: EstadoOption[];
}) {
  const router = useRouter();
  const tractorMediaRef = useRef<ListingMediaFieldHandle>(null);
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<Modelo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [legalDoc, setLegalDoc] = useState<"termos" | null>(null);

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const brandId = e.target.value;
    setModeloSelecionado(null);
    setError("");
    if (!brandId) {
      setModelos([]);
      return;
    }
    try {
      const fetchedModels = await getModelsByBrand(brandId);
      setModelos(fetchedModels);
    } catch {
      setModelos([]);
      setError("Não foi possível carregar os modelos desta marca.");
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const tractorMedia = tractorMediaRef.current?.getSnapshot();

    if (!tractorMedia || tractorMedia.checking) {
      setError("Aguarde a verificação dos arquivos antes de publicar.");
      setLoading(false);
      return;
    }

    if (tractorMedia.photos.length < 2) {
      setError("É obrigatório enviar no mínimo 2 fotos do trator.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.delete("fotos");
    formData.delete("video");

    if (tractorMedia.video) {
      const check = await validateVideoFile(tractorMedia.video);
      if ("error" in check) {
        setError(check.error);
        setLoading(false);
        return;
      }
    }

    setStatus("Preparando fotos...");
    const compressed = await Promise.all(tractorMedia.photos.map(compressImage));
    compressed.forEach((file) => formData.append("fotos", file));

    try {
      setStatus("Publicando anúncio...");
      const result = await postFormData<{ error?: string; id?: string }>(
        "/anuncios/novo/enviar",
        formData,
        60_000
      );

      if (result.error || !result.id) {
        if (isAuthRequiredMessage(result.error)) {
          window.location.assign("/anuncios/novo");
          return;
        }
        setError(
          result.error ||
            "Não foi possível publicar. Abra Meus anúncios para conferir."
        );
        setLoading(false);
        setStatus("");
        return;
      }

      if (tractorMedia.video) {
        setStatus("Enviando vídeo...");
        const demoVideo = await uploadOptionalVideo(result.id, tractorMedia.video);
        if ("error" in demoVideo) {
          router.push(`/anuncios/${result.id}?aviso=video`);
          router.refresh();
          return;
        }
      }

      router.push(`/anuncios/${result.id}`);
      router.refresh();
    } catch {
      setError(
        "Não foi possível enviar o anúncio. Confira em Meus anúncios se ele já foi criado."
      );
      setLoading(false);
      setStatus("");
    }
  }

  return (
    <>
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-md text-sm font-medium border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="md:col-span-2">
          <label htmlFor="titulo" className="block text-sm font-bold text-earth-800 mb-1">Título do Anúncio *</label>
          <input type="text" id="titulo" name="titulo" required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: Trator Valtra A94 em excelente estado" />
        </div>

        <div>
          <label htmlFor="marca" className="block text-sm font-bold text-earth-800 mb-1">Marca *</label>
          <select id="marca" required onChange={handleBrandChange} className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-colors">
            <option value="">Selecione a Marca</option>
            {marcas.map(m => <option key={m.id} value={m.id}>{m.nome}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="model_id" className="block text-sm font-bold text-earth-800 mb-1">Modelo *</label>
          <select
            id="model_id"
            name="model_id"
            required
            disabled={modelos.length === 0}
            onChange={(e) => {
              setModeloSelecionado(modelos.find((m) => m.id === e.target.value) ?? null);
            }}
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white disabled:bg-earth-100 disabled:text-earth-500 transition-colors"
          >
            <option value="">Selecione o Modelo</option>
            {modelos.map(m => <option key={m.id} value={m.id}>{m.nome} ({m.ano} - {m.potencia}cv)</option>)}
          </select>
        </div>

        <ListingSpecFields specs={modeloSelecionado} />

        <div>
          <label htmlFor="preco" className="block text-sm font-bold text-earth-800 mb-1">Preço (R$) *</label>
          <input type="number" id="preco" name="preco" required min="0" step="0.01" className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: 150000.00" />
        </div>

        <div>
          <label htmlFor="horas_uso" className="block text-sm font-bold text-earth-800 mb-1">Horas de Uso *</label>
          <input type="number" id="horas_uso" name="horas_uso" required min="0" className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors" placeholder="Ex: 1200" />
        </div>

        <LocationFields estados={estados} />

        <div>
          <label htmlFor="tipo_servico_id" className="block text-sm font-bold text-earth-800 mb-1">Tipo de Serviço Realizado *</label>
          <select id="tipo_servico_id" name="tipo_servico_id" required className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-colors">
            <option value="">Selecione o tipo</option>
            {tiposServico.map((t) => (
              <option key={t.id} value={t.id}>{t.nome}</option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="descricao" className="block text-sm font-bold text-earth-800 mb-1">Descrição *</label>
          <p className="mb-2 text-sm text-earth-500">
            Conte o estado do trator e o que acompanha a venda. Fotos de revisão
            ou nota fiscal vão no campo de fotos, abaixo.
          </p>
          <textarea
            id="descricao"
            name="descricao"
            rows={6}
            required
            className="w-full resize-none rounded-lg border border-earth-300 bg-earth-50/50 px-4 py-3 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
            placeholder="Ex.: Trator em bom estado, pneus dianteiros novos. Acompanha lâmina e conjunto de pesos."
          />
        </div>

        <ListingMediaField
          ref={tractorMediaRef}
          required
          verifyDuplicates
          label="Fotos e vídeo"
          hint="Envie no mínimo 2 fotos nítidas do trator (lado maior com pelo menos 640 pixels). Fotos muito pequenas ou repetidas são recusadas com aviso neste campo. Vídeo opcional: MP4, WEBM ou MOV, até 40 MB."
          onError={setError}
        />
      </div>

      <div className="pt-6 border-t border-earth-200 mt-8">
        <div className="mb-4 flex items-start gap-3 rounded-xl border border-earth-200 bg-white p-4 text-sm font-medium text-earth-700">
          <input
            id="aceite_termos"
            type="checkbox"
            name="aceite_termos"
            required
            className="mt-0.5 h-5 w-5 accent-primary-700"
          />
          <div className="leading-relaxed">
            <label htmlFor="aceite_termos" className="cursor-pointer">
              Li e aceito os{" "}
            </label>
            <button
              type="button"
              onClick={() => setLegalDoc("termos")}
              className="font-bold text-primary-700 hover:underline"
            >
              termos do anúncio
            </button>
            .
          </div>
        </div>
        <button 
          type="submit" 
          disabled={loading} 
          className="w-full flex justify-center items-center py-4 px-4 border border-transparent text-lg font-bold rounded-xl text-white bg-primary-700 hover:bg-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-colors shadow-sm"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              {status || "Publicando anúncio..."}
            </>
          ) : (
            "Anunciar trator"
          )}
        </button>
      </div>
    </form>
    <LegalModal
      open={legalDoc !== null}
      doc={legalDoc}
      onClose={() => setLegalDoc(null)}
    />
    </>
  );
}
