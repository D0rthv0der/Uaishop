"use client";

import { useRef, useState } from "react";
import { Video } from "lucide-react";

type ExistingVideo = {
  id: string;
  video_url: string;
};

export default function VideoFields({
  existing = [],
}: {
  existing?: ExistingVideo[];
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");

  return (
    <div className="md:col-span-2 space-y-4">
      <div>
        <label className="block text-sm font-bold text-earth-800 mb-1">
          Vídeo de demonstração (opcional)
        </label>
        <p className="text-sm text-earth-500 mb-3">
          O vídeo é facultativo. Envie um arquivo curto (MP4/WEBM, até 25 MB) ou um link do YouTube/Vimeo para mostrar o trator em funcionamento.
        </p>
      </div>

      {existing.length > 0 && (
        <ul className="space-y-2 rounded-lg border border-earth-200 bg-earth-50 p-4">
          {existing.map((video) => (
            <li key={video.id} className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                name="remover_video"
                value={video.id}
                id={`remover-video-${video.id}`}
                className="mt-1"
              />
              <label htmlFor={`remover-video-${video.id}`} className="min-w-0">
                <span className="font-medium text-earth-800">Remover este vídeo</span>
                <span className="block text-earth-500 truncate">{video.video_url}</span>
              </label>
            </li>
          ))}
        </ul>
      )}

      <div>
        <label htmlFor="video_link" className="block text-sm font-bold text-earth-800 mb-1">
          Link do YouTube ou Vimeo
        </label>
        <input
          type="url"
          id="video_link"
          name="video_link"
          placeholder="https://www.youtube.com/watch?v=..."
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
        />
      </div>

      <div>
        <label className="block text-sm font-bold text-earth-800 mb-1">
          Ou enviar um arquivo de vídeo
        </label>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-earth-300 rounded-lg text-earth-700 hover:bg-earth-50"
        >
          <Video className="w-5 h-5" />
          {fileName || "Selecionar vídeo (opcional)"}
        </button>
        <input
          ref={inputRef}
          type="file"
          name="video"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setFileName(file ? file.name : "");
          }}
        />
      </div>
    </div>
  );
}
