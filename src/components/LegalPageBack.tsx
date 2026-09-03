"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

export function LegalPageBack() {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        if (window.history.length > 1) {
          router.back();
          return;
        }
        router.push("/auth/register");
      }}
      className="inline-flex items-center gap-2 text-earth-500 hover:text-earth-800 font-medium mb-8 transition-colors"
    >
      <ArrowLeft className="w-4 h-4" /> Voltar
    </button>
  );
}
