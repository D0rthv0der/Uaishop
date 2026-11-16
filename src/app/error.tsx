"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { LogoMark } from "@/components/LogoMark";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[uaishop] erro de página", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
      <LogoMark size={48} />
      <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-accent-600">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-earth-900">
        Algo deu errado
      </h1>
      <p className="mt-2 max-w-md text-earth-600">
        Não foi possível concluir esta ação agora. Você pode tentar de novo ou
        voltar para a página inicial.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary-800 px-5 py-3 text-sm font-bold text-white hover:bg-primary-900"
        >
          <RotateCcw className="h-4 w-4" />
          Tentar de novo
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-earth-300 bg-white px-5 py-3 text-sm font-bold text-earth-800 hover:bg-earth-50"
        >
          Ir para o início
        </Link>
      </div>
    </div>
  );
}
