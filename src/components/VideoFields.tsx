"use client";

import { useState } from "react";
import { Video } from "lucide-react";

type ExistingVideo = {
  id: string;
  video_url: string;
};

type Mode = "none" | "link" | "file";

export default function VideoFields({
  existing = [],
}: {
  existing?: ExistingVideo[];
}) {
  const [mode, setMode] = useState<Mode>("none");
  const [fileName, setFileName] = useState("");

  return (
    <div className="md:col-span-2 space-y-4">
      <div>
        <label className="block text-sm font-bold text-earth-800 mb-1">
          Vídeo de demonstração (opcional)
        </label>
        <p className="text-sm text-earth-500 mb-3">
          Facultativo. Escolha um link do YouTube/Vimeo ou um arquivo curto (MP4, WEBM ou MOV, até 25 MB).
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

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["none", "Sem vídeo"],
            ["link", "Link (YouTube/Vimeo)"],
            ["file", "Arquivo de vídeo"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => {
              setMode(value);
              if (value !== "file") setFileName("");
            }}
            className={`px-4 py-2 rounded-lg text-sm font-bold border transition-colors ${
              mode === value
                ? "bg-primary-700 text-white border-primary-700"
                : "bg-white text-earth-700 border-earth-300 hover:bg-earth-50"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "link" && (
        <div>
          <label htmlFor="video_link" className="block text-sm font-bold text-earth-800 mb-1">
            Link do YouTube ou Vimeo
          </label>
          <input
            type="text"
            id="video_link"
            name="video_link"
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=... ou youtu.be/..."
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50"
          />
        </div>
      )}

      {mode === "file" && (
        <div>
          <label className="block text-sm font-bold text-earth-800 mb-1">
            Arquivo de vídeo
          </label>
          <label className="w-full flex items-center justify-center gap-2 px-4 py-3 border border-dashed border-earth-300 rounded-lg text-earth-700 hover:bg-earth-50 cursor-pointer">
            <Video className="w-5 h-5" />
            {fileName || "Selecionar MP4, WEBM ou MOV (até 25 MB)"}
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
      )}
    </div>
  );
}
