"use client";

import { useState, useRef } from "react";
import { getModelsByBrand } from "@/app/actions/model";
import { checkTractorPhoto } from "@/app/actions/tractor";
import { hashImageFile } from "@/lib/imageHash";
import { compressImage } from "@/lib/compressImage";
import { postFormData } from "@/lib/publishClient";
import { validateVideoFile } from "@/lib/video";
import { useRouter } from "next/navigation";
import { Loader2, UploadCloud, Video, X } from "lucide-react";
import LocationFields from "@/components/LocationFields";
import { LegalModal } from "@/components/LegalModal";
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
  const [modelos, setModelos] = useState<Modelo[]>([]);
  const [modeloSelecionado, setModeloSelecionado] = useState<Modelo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [legalDoc, setLegalDoc] = useState<"termos" | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);

  // Galeria de Imagens State
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [selectedHashes, setSelectedHashes] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [checkingPhotos, setCheckingPhotos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const checkingRef = useRef(false);

  async function handleBrandChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const brandId = e.target.value;
    if (brandId) {
      const fetchedModels = await getModelsByBrand(brandId);
      setModelos(fetchedModels);
      setModeloSelecionado(null);
    } else {
      setModelos([]);
      setModeloSelecionado(null);
    }
  }

  // File Handlers
  function isVideoFile(file: File) {
    return file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
  }

  function applyVideo(file: File) {
    const check = validateVideoFile(file);
    if ("error" in check) {
      setError(check.error);
      return false;
    }
    setVideoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setVideoFile(file);
    return true;
  }

  function removeVideo() {
    setVideoFile(null);
    setVideoPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
  }

  async function processMedia(files: FileList | File[]) {
    const incoming = Array.from(files);
    const videos = incoming.filter(isVideoFile);
    const newFiles = incoming.filter((f) => f.type.startsWith("image/"));

    if (videos[0]) {
      applyVideo(videos[0]);
    }

    if (newFiles.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (checkingRef.current) return;

    checkingRef.current = true;
    setCheckingPhotos(true);
    setError("");

    const accepted: File[] = [];
    const acceptedUrls: string[] = [];
    const acceptedHashes: string[] = [];
    const rejectedMessages: string[] = [];
    const hashesThisRound = new Set<string>();

    try {
      for (const file of newFiles) {
        const hash = await hashImageFile(file);

        if (selectedHashes.includes(hash) || hashesThisRound.has(hash)) {
          rejectedMessages.push(
            `A foto "${file.name}" está repetida neste anúncio. Envie fotos diferentes.`
          );
          continue;
        }

        hashesThisRound.add(hash);

        const formData = new FormData();
        formData.append("hash", hash);
        const result = await checkTractorPhoto(formData);

        if (result.ok) {
          accepted.push(file);
          acceptedUrls.push(URL.createObjectURL(file));
          acceptedHashes.push(hash);
        } else {
          hashesThisRound.delete(hash);
          rejectedMessages.push(result.error);
        }
      }

      if (accepted.length > 0) {
        setSelectedFiles((prev) => [...prev, ...accepted]);
        setPreviewUrls((prev) => [...prev, ...acceptedUrls]);
        setSelectedHashes((prev) => [...prev, ...acceptedHashes]);
      }

      if (rejectedMessages.length > 0) {
        setError(rejectedMessages[0]);
      }
    } catch {
      setError("Não foi possível verificar as fotos. Tente novamente.");
    } finally {
      checkingRef.current = false;
      setCheckingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) {
      processMedia(e.target.files);
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (!checkingRef.current && e.dataTransfer.files) {
      processMedia(e.dataTransfer.files);
    }
  }

  function removeFile(index: number) {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setSelectedHashes(prev => prev.filter((_, i) => i !== index));
    setPreviewUrls(prev => {
      // Release memory
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, i) => i !== index);
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (checkingRef.current) {
      setError("Aguarde a verificação das fotos antes de publicar.");
      setLoading(false);
      return;
    }

    if (selectedFiles.length < 2) {
      setError("É obrigatório enviar no mínimo 2 fotos do trator.");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);
    formData.delete("fotos");
    formData.delete("video");

    if (videoFile) {
      const check = validateVideoFile(videoFile);
      if ("error" in check) {
        setError(check.error);
        setLoading(false);
        return;
      }
    }

    setStatus("Preparando fotos...");
    const compressed = await Promise.all(selectedFiles.map(compressImage));
    compressed.forEach((file) => formData.append("fotos", file));

    try {
      setStatus("Publicando anúncio...");
      const result = await postFormData<{ error?: string; id?: string }>(
        "/anuncios/novo/enviar",
        formData,
        60_000
      );

      if (result.error || !result.id) {
        setError(
          result.error ||
            "Não foi possível publicar. Abra Meus anúncios para conferir."
        );
        setLoading(false);
        setStatus("");
        return;
      }

      if (videoFile instanceof File && videoFile.size > 0) {
        setStatus("Enviando vídeo...");
        const videoData = new FormData();
        videoData.append("video", videoFile);
        const videoResult = await postFormData<{ error?: string }>(
          `/anuncios/${result.id}/video`,
          videoData,
          95_000
        );
        if (videoResult.error) {
          router.push(`/anuncios/${result.id}`);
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
            Conte o estado do trator, o que acompanha a venda e o histórico de manutenção
            (revisões, troca de óleo, peças trocadas e quando foram feitas).
          </p>
          <textarea
            id="descricao"
            name="descricao"
            rows={6}
            required
            className="w-full resize-none rounded-lg border border-earth-300 bg-earth-50/50 px-4 py-3 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500"
            placeholder="Ex.: Trator em bom estado, pneus dianteiros novos. Última revisão em março de 2026, óleo e filtros trocados. Acompanha lâmina e conjunto de pesos."
          />
        </div>

        <div className="md:col-span-2 mt-4">
          <label className="mb-1 block text-sm font-bold text-earth-800">
            Fotos e vídeo *
          </label>
          <p className="mb-3 text-sm text-earth-500">
            Envie no mínimo 2 fotos. O vídeo de demonstração é opcional (MP4, WEBM ou MOV, até 60 MB).
          </p>

          <div
            className={`w-full rounded-xl border-2 border-dashed p-5 text-center transition-colors sm:p-8 ${
              checkingPhotos
                ? "border-primary-500 bg-primary-50 cursor-wait"
                : isDragging
                  ? "border-primary-500 bg-primary-50 cursor-pointer"
                  : "border-earth-300 bg-earth-50 hover:bg-earth-100 cursor-pointer"
            }`}
            onDragOver={(e) => { e.preventDefault(); if (!checkingPhotos) setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => { if (!checkingPhotos) fileInputRef.current?.click(); }}
          >
            {checkingPhotos ? (
              <Loader2 className="w-12 h-12 mx-auto mb-3 text-primary-600 animate-spin" />
            ) : (
              <UploadCloud className={`w-12 h-12 mx-auto mb-3 ${isDragging ? "text-primary-600" : "text-earth-400"}`} />
            )}
            <p className="text-base font-medium text-earth-700 sm:text-lg">
              {checkingPhotos ? "Verificando as fotos..." : "Toque ou arraste fotos e vídeo para cá"}
            </p>
            <p className="text-earth-500 text-sm mt-1">
              {checkingPhotos
                ? "Aguarde a verificação. Não atualize a página."
                : "Fotos: JPG, PNG ou WEBP. Vídeo: um arquivo curto do trator em funcionamento."}
            </p>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
              className="hidden"
              ref={fileInputRef}
              disabled={checkingPhotos}
              onChange={handleFileSelect}
            />
          </div>

          {(previewUrls.length > 0 || videoFile) && (
            <div
              className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
              onClick={(e) => e.stopPropagation()}
            >
              {previewUrls.map((url, index) => (
                <div key={`foto-${index}`} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-earth-200 bg-earth-100">
                  <img src={url} alt={`Foto ${index + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(index);
                    }}
                    className="absolute top-2 right-2 rounded-full bg-red-500 p-2.5 text-white shadow-md hover:bg-red-600"
                    title="Remover foto"
                    aria-label={`Remover foto ${index + 1}`}
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              ))}
              {videoFile && (
                <div className="relative flex aspect-square flex-col items-center justify-center overflow-hidden rounded-lg border border-earth-200 bg-earth-900 text-white">
                  {videoPreviewUrl ? (
                    <video src={videoPreviewUrl} className="h-full w-full object-cover" muted />
                  ) : (
                    <Video className="h-10 w-10 text-white/80" />
                  )}
                  <span className="absolute bottom-0 left-0 right-0 truncate bg-black/60 px-2 py-1 text-center text-xs font-bold">
                    Vídeo · {videoFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeVideo();
                    }}
                    className="absolute top-2 right-2 rounded-full bg-red-500 p-2.5 text-white shadow-md hover:bg-red-600"
                    title="Remover vídeo"
                    aria-label="Remover vídeo"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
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
          disabled={loading || checkingPhotos} 
          className="w-full flex justify-center items-center py-4 px-4 border border-transparent text-lg font-bold rounded-xl text-white bg-primary-700 hover:bg-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-colors shadow-sm"
        >
          {checkingPhotos ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Verificando fotos...
            </>
          ) : loading ? (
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
