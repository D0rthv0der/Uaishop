import { getVideoPlayback } from "@/lib/video";

export default function TractorVideoPlayer({
  videos,
}: {
  videos: { id: string; video_url: string }[];
}) {
  if (!videos.length) return null;

  return (
    <div className="mt-6 space-y-4">
      <h3 className="text-lg font-semibold text-earth-800">
        Vídeo de demonstração
      </h3>
      {videos.map((video) => {
        const playback = getVideoPlayback(video.video_url);
        return (
          <div
            key={video.id}
            className="w-full aspect-video bg-earth-900 rounded-lg overflow-hidden"
          >
            {playback.type === "file" ? (
              <video
                src={playback.src}
                controls
                className="w-full h-full"
                preload="metadata"
              >
                Seu navegador não reproduz este vídeo.
              </video>
            ) : (
              <iframe
                src={playback.src}
                title="Vídeo de demonstração do trator"
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
