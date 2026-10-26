"use client";

import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Loader2, UploadCloud, Video, X } from "lucide-react";
import { checkTractorPhoto } from "@/app/actions/tractor";
import { hashImageFile } from "@/lib/imageHash";
import { validateVideoFile } from "@/lib/video";

type ListingMediaSnapshot = {
  photos: File[];
  video: File | null;
  checking: boolean;
};

export type ListingMediaFieldHandle = {
  getSnapshot: () => ListingMediaSnapshot;
};

type ListingMediaFieldProps = {
  label: string;
  hint: string;
  required?: boolean;
  verifyDuplicates?: boolean;
  onError?: (message: string) => void;
};

export const ListingMediaField = forwardRef<
  ListingMediaFieldHandle,
  ListingMediaFieldProps
>(function ListingMediaField(
  {
    label,
    hint,
    required = false,
    verifyDuplicates = false,
    onError,
  },
  ref
) {
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [selectedHashes, setSelectedHashes] = useState<string[]>([]);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [checkingPhotos, setCheckingPhotos] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const checkingRef = useRef(false);

  useImperativeHandle(ref, () => ({
    getSnapshot: () => ({
      photos: selectedFiles,
      video: videoFile,
      checking: checkingPhotos,
    }),
  }));

  function isVideoFile(file: File) {
    return file.type.startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name);
  }

  async function applyVideo(file: File) {
    const check = await validateVideoFile(file);
    if ("error" in check) {
      onError?.(check.error);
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
    const newFiles = incoming.filter((file) => file.type.startsWith("image/"));

    if (videos[0]) {
      await applyVideo(videos[0]);
    }

    if (newFiles.length === 0) {
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (checkingRef.current) return;

    checkingRef.current = true;
    setCheckingPhotos(true);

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
            `A foto "${file.name}" está repetida neste campo. Envie arquivos diferentes.`
          );
          continue;
        }

        hashesThisRound.add(hash);

        if (verifyDuplicates) {
          const formData = new FormData();
          formData.append("hash", hash);
          const result = await checkTractorPhoto(formData);
          if (!result.ok) {
            hashesThisRound.delete(hash);
            rejectedMessages.push(result.error);
            continue;
          }
        }

        accepted.push(file);
        acceptedUrls.push(URL.createObjectURL(file));
        acceptedHashes.push(hash);
      }

      if (accepted.length > 0) {
        setSelectedFiles((prev) => [...prev, ...accepted]);
        setPreviewUrls((prev) => [...prev, ...acceptedUrls]);
        setSelectedHashes((prev) => [...prev, ...acceptedHashes]);
      }

      if (rejectedMessages.length > 0) {
        onError?.(rejectedMessages[0]);
      }
    } catch {
      onError?.("Não foi possível anexar os arquivos. Tente novamente.");
    } finally {
      checkingRef.current = false;
      setCheckingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  function removeFile(index: number) {
    setSelectedFiles((prev) => prev.filter((_, item) => item !== index));
    setSelectedHashes((prev) => prev.filter((_, item) => item !== index));
    setPreviewUrls((prev) => {
      URL.revokeObjectURL(prev[index]);
      return prev.filter((_, item) => item !== index);
    });
  }

  const hasPreview = previewUrls.length > 0 || videoFile;

  return (
    <div className="md:col-span-2 mt-4">
      <label className="mb-1 block text-sm font-bold text-earth-800">
        {label}
        {required ? " *" : ""}
      </label>
      <p className="mb-3 text-sm text-earth-500">{hint}</p>

      <div
        className={`w-full rounded-xl border-2 border-dashed p-5 text-center transition-colors sm:p-8 ${
          checkingPhotos
            ? "border-primary-500 bg-primary-50 cursor-wait"
            : isDragging
              ? "border-primary-500 bg-primary-50 cursor-pointer"
              : "border-earth-300 bg-earth-50 hover:bg-earth-100 cursor-pointer"
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!checkingPhotos) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          if (!checkingRef.current && event.dataTransfer.files) {
            void processMedia(event.dataTransfer.files);
          }
        }}
        onClick={() => {
          if (!checkingPhotos) fileInputRef.current?.click();
        }}
      >
        {checkingPhotos ? (
          <Loader2 className="mx-auto mb-3 h-12 w-12 animate-spin text-primary-600" />
        ) : (
          <UploadCloud
            className={`mx-auto mb-3 h-12 w-12 ${isDragging ? "text-primary-600" : "text-earth-400"}`}
          />
        )}
        <p className="text-base font-medium text-earth-700 sm:text-lg">
          {checkingPhotos
            ? "Verificando os arquivos..."
            : "Toque ou arraste fotos e vídeo para cá"}
        </p>
        <p className="mt-1 text-sm text-earth-500">
          {checkingPhotos
            ? "Aguarde a verificação. Não atualize a página."
            : "Fotos: JPG, PNG, WEBP ou GIF, até 8 MB. Vídeo: um arquivo, se quiser anexar."}
        </p>
        <input
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          className="hidden"
          ref={fileInputRef}
          disabled={checkingPhotos}
          onChange={(event) => {
            if (event.target.files) void processMedia(event.target.files);
          }}
        />
      </div>

      {hasPreview && (
        <div
          className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          onClick={(event) => event.stopPropagation()}
        >
          {previewUrls.map((url, index) => (
            <div
              key={`foto-${index}`}
              className="relative flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-earth-200 bg-earth-100"
            >
              <img
                src={url}
                alt={`Anexo ${index + 1}`}
                className="h-full w-full object-cover"
              />
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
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
                <video
                  src={videoPreviewUrl}
                  className="h-full w-full object-cover"
                  muted
                />
              ) : (
                <Video className="h-10 w-10 text-white/80" />
              )}
              <span className="absolute right-0 bottom-0 left-0 truncate bg-black/60 px-2 py-1 text-center text-xs font-bold">
                Vídeo · {videoFile.name}
              </span>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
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
  );
});

ListingMediaField.displayName = "ListingMediaField";
