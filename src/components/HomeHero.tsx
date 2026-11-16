"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { SearchField } from "@/components/SearchField";
import { addSearchHistory } from "@/lib/searchHistory";
import { plainLine } from "@/lib/textGuard";

const SLIDES = [
  {
    src: "/images/hero-1.webp",
    alt: "Trator verde trabalhando no campo",
  },
  {
    src: "/images/operacoes/plantio.webp",
    alt: "Trator com plantadeira no campo",
  },
  {
    src: "/images/hero-3.webp",
    alt: "Trator em campo sob o sol",
  },
] as const;

const SLIDE_MS = 6000;

export function HomeHero() {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready || paused) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [paused, ready]);

  function goToSearch(query: string) {
    const value = plainLine(query, 80);
    if (value) addSearchHistory(value);
    router.push(value ? `/tratores?q=${encodeURIComponent(value)}` : "/tratores");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    goToSearch(String(data.get("q") || ""));
  }

  return (
    <section
      className="relative h-[min(62vh,440px)] min-h-[300px] sm:h-[min(68vh,520px)] lg:h-[560px]"
      aria-roledescription="carrossel"
      aria-label="Destaques"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="absolute inset-0 overflow-hidden">
        {SLIDES.map((slide, slideIndex) => {
          const active = slideIndex === index;
          return (
            <img
              key={slide.src}
              src={slide.src}
              alt=""
              aria-hidden="true"
              loading={slideIndex === 0 ? "eager" : "lazy"}
              {...(slideIndex === 0 ? { fetchPriority: "high" as const } : {})}
              decoding="async"
              className={`absolute inset-0 h-full w-full object-cover motion-safe:transition-opacity motion-safe:duration-700 ${
                active ? "opacity-100" : "opacity-0"
              }`}
            />
          );
        })}
        <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/30 to-black/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/20" />
      </div>

      <div
        role="tablist"
        aria-label="Fotos do destaque"
        className="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 flex-row items-center gap-2 lg:top-1/2 lg:left-5 lg:translate-x-0 lg:-translate-y-1/2 lg:flex-col"
      >
        {SLIDES.map((slide, slideIndex) => {
          const active = slideIndex === index;
          return (
            <button
              key={slide.src}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Foto ${slideIndex + 1}`}
              onClick={() => setIndex(slideIndex)}
              className={`rounded-full transition-all ${
                active
                  ? "h-1.5 w-6 bg-white lg:h-10 lg:w-1"
                  : "h-1.5 w-1.5 bg-white/45 hover:bg-white/75 lg:h-5 lg:w-0.5"
              }`}
            />
          );
        })}
      </div>

      <div className="relative z-10 mx-auto flex h-full w-full min-w-0 max-w-7xl flex-col justify-end px-4 pb-10 pt-8 sm:justify-center sm:px-6 sm:py-14 lg:px-6">
        <div className="w-full min-w-0 max-w-2xl">
          <h1 className="text-[clamp(1.2rem,6.4vw,2.45rem)] leading-[1.15] font-black tracking-wide text-white uppercase drop-shadow-md">
            Encontre o trator que a sua terra precisa
          </h1>
          <p className="mt-3 w-full text-sm leading-relaxed text-white/95 sm:mt-4 sm:text-base">
            Compare anúncios, fale direto com o vendedor e anuncie o seu.
          </p>

          <form onSubmit={onSubmit} className="mt-5 w-full sm:mt-10">
            <div className="flex items-stretch rounded-full bg-white p-1 pl-3 shadow-lg outline-none sm:pl-5">
              <div className="min-w-0 flex-1">
                <SearchField
                  variant="hero"
                  placeholder="Buscar por marca, modelo ou localidade"
                  onPick={goToSearch}
                />
              </div>
              <button
                type="submit"
                className="flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#5d8d0e] px-4 text-sm font-bold text-white hover:bg-[#4e780c] focus-visible:outline-offset-0 sm:px-6"
              >
                <Search className="h-4 w-4" />
                <span className="hidden sm:inline">Buscar</span>
                <span className="sr-only sm:hidden">Buscar</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
