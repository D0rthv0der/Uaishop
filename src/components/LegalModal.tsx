"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { LegalDocument, legalTitle, type LegalDoc } from "@/components/LegalDocument";

export function LegalModal({
  open,
  doc,
  onClose,
}: {
  open: boolean;
  doc: LegalDoc | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || !doc || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-earth-500 hover:bg-earth-100"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>
        <h2
          id="legal-modal-title"
          className="text-2xl font-black text-earth-900 mb-2 pr-10"
        >
          {legalTitle(doc)}
        </h2>
        <p className="text-sm text-earth-500 mb-6">
          Última atualização: 10 de Junho de 2026
        </p>
        <LegalDocument doc={doc} />
        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full py-3 rounded-xl bg-primary-800 text-white font-bold hover:bg-primary-900"
        >
          Fechar e voltar ao cadastro
        </button>
      </div>
    </div>,
    document.body
  );
}
