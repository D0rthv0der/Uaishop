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
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
        className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[85vh] sm:rounded-2xl sm:p-8"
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
      </div>
    </div>,
    document.body
  );
}
