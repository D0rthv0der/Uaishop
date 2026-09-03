"use client";

import { useState } from "react";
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
  const [fileName, setFileName] = useState("");

  return (
    <div className="md:col-span-2 space-y-4">
      <div>
        <label className="block text-sm font-bold text-earth-800 mb-1">
          Vídeo de demonstração (opcional)
        </label>
        <p className="text-sm text-earth-500 mb-3">
          Envie um arquivo curto do trator em funcionamento. Aceito MP4, WEBM ou
          MOV, até 25 MB. Arquivos menores (até 15 MB) publicam mais rápido.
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

      <label className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-earth-300 rounded-lg text-earth-700 hover:bg-earth-50 cursor-pointer">
        <Video className="w-5 h-5" />
        {fileName || "Selecionar arquivo de vídeo (MP4, WEBM ou MOV)"}
        <input
          type="file"
          name="video"
          accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            setFileName(file ? file.name : "");
          }}
        />
      </label>
    </div>
  );
}
