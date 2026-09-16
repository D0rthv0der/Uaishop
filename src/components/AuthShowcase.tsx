"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";

const SLIDES = [
  {
    src: "/images/operacoes/plantio.png",
    lines: ["Anuncie grátis.", "Seu equipamento agrícola visto por quem procura."],
    subtitle: "Compare anúncios, fale direto com o vendedor e anuncie o seu.",
  },
  {
    src: "/images/hero-1.png",
    lines: ["A força do agronegócio,", "na palma da sua mão."],
    subtitle: "Compare anúncios, fale direto com o vendedor e anuncie o seu.",
  },
  {
    src: "/images/hero-3.png",
    lines: ["O trator certo,", "sem sair da fazenda."],
    subtitle: "Compare anúncios, fale direto com o vendedor e anuncie o seu.",
  },
  {
    src: "/images/auth-bg.png",
    lines: ["Negócio de trator,", "do jeito de quem entende o campo."],
    subtitle: "Compare anúncios, fale direto com o vendedor e anuncie o seu.",
  },
] as const;

const HOLD_MS = 5600;
const FADE_MS = 500;

export function AuthShowcase() {
  const [index, setIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let fadeTimer = 0;
    const cycle = window.setInterval(() => {
      setVisible(false);
      fadeTimer = window.setTimeout(() => {
        setIndex((current) => (current + 1) % SLIDES.length);
        setVisible(true);
      }, FADE_MS);
    }, HOLD_MS);

    return () => {
      window.clearInterval(cycle);
      window.clearTimeout(fadeTimer);
    };
  }, []);

  const slide = SLIDES[index];

  return (
    <div className="relative hidden h-screen w-1/2 overflow-hidden bg-earth-900 lg:sticky lg:top-0 lg:flex">
      {SLIDES.map((item, slideIndex) => (
        <img
          key={item.src}
          src={item.src}
          alt=""
          aria-hidden="true"
          className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-500 ${
            slideIndex === index && visible ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40" />
      <div className="relative z-10 flex h-full w-full flex-col p-12 text-white">
        <Link href="/" className="flex items-center gap-2" title="UaiShop">
          <span className="rounded-xl border border-white/20 bg-white/10 p-2 backdrop-blur-md">
            <LogoMark size={32} />
          </span>
          <span className="text-3xl font-black tracking-tight text-white drop-shadow-sm">
            UaiShop
          </span>
        </Link>

        <div
          className={`mt-16 max-w-xl border-l-4 border-white pl-6 transition-all duration-300 ${
            visible ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
          }`}
        >
          <h1
            aria-live="polite"
            className="min-h-[8.5rem] text-5xl font-extrabold leading-tight drop-shadow-lg xl:min-h-[10rem] xl:text-6xl"
          >
            {slide.lines.map((line, lineIndex) => (
              <span key={`${index}-${lineIndex}`}>
                {lineIndex > 0 ? <br /> : null}
                {line}
              </span>
            ))}
          </h1>
          <p className="mt-5 text-lg text-white/90">{slide.subtitle}</p>
        </div>
      </div>
    </div>
  );
}
