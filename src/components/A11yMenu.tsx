"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Contrast, Minus, Plus, RotateCcw, Type, X } from "lucide-react";
import {
  applyA11y,
  CONTRAST_LABELS,
  CONTRAST_LEVELS,
  DEFAULT_A11Y,
  FONT_LABELS,
  FONT_LEVELS,
  getA11yServerSnapshot,
  readA11y,
  saveA11y,
  subscribeA11y,
  type A11ySettings,
} from "@/lib/a11y";

type A11yContextValue = {
  settings: A11ySettings;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
};

const A11yContext = createContext<A11yContextValue | null>(null);

export function useA11y() {
  const value = useContext(A11yContext);
  if (!value) {
    throw new Error("useA11y precisa estar dentro de A11yProvider");
  }
  return value;
}

function StepBar({ value, max }: { value: number; max: number }) {
  return (
    <div className="mt-3 flex gap-1" aria-hidden="true">
      {Array.from({ length: max }, (_, index) => (
        <span
          key={index}
          className={`h-1.5 flex-1 rounded-full ${
            index <= value ? "bg-primary-700" : "bg-earth-200"
          }`}
        />
      ))}
    </div>
  );
}

export function A11yProvider({ children }: { children: ReactNode }) {
  const settings = useSyncExternalStore(subscribeA11y, readA11y, getA11yServerSnapshot);
  const [panelOpen, setPanelOpen] = useState(false);
  const titleId = useId();

  useEffect(() => {
    applyA11y(settings);
  }, [settings]);

  useEffect(() => {
    if (!panelOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPanelOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [panelOpen]);

  function update(next: A11ySettings) {
    applyA11y(next);
    saveA11y(next);
  }

  const value = useMemo<A11yContextValue>(
    () => ({
      settings,
      panelOpen,
      openPanel: () => setPanelOpen(true),
      closePanel: () => setPanelOpen(false),
    }),
    [settings, panelOpen]
  );

  return (
    <A11yContext.Provider value={value}>
      {children}

      {panelOpen && (
        <button
          type="button"
          className="fixed inset-0 z-[69] bg-earth-900/20"
          aria-label="Fechar acessibilidade"
          onClick={() => setPanelOpen(false)}
        />
      )}

      <div className="fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[70] flex flex-col items-end sm:right-6 sm:bottom-6">
        {panelOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            id={`${titleId}-painel`}
            className="absolute right-0 bottom-16 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-earth-200 bg-white p-4 shadow-xl"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <h2 id={titleId} className="font-black text-earth-900">
                  Acessibilidade
                </h2>
                <p className="mt-0.5 text-sm text-earth-500">
                  Fonte e contraste deste aparelho
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-earth-500 hover:bg-earth-50 hover:text-earth-800"
                aria-label="Fechar"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-earth-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-earth-50 text-earth-800">
                    <Type className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-earth-900">Fonte</p>
                    <p className="text-xs text-earth-500">{FONT_LABELS[settings.font]}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      update({ ...settings, font: Math.max(0, settings.font - 1) })
                    }
                    disabled={settings.font === 0}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-earth-200 text-earth-800 hover:bg-earth-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Diminuir fonte"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      update({
                        ...settings,
                        font: Math.min(FONT_LEVELS - 1, settings.font + 1),
                      })
                    }
                    disabled={settings.font === FONT_LEVELS - 1}
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-earth-200 text-earth-800 hover:bg-earth-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Aumentar fonte"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <StepBar value={settings.font} max={FONT_LEVELS} />
            </div>

            <div className="mt-2 rounded-xl border border-earth-200 p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-earth-50 text-earth-800">
                    <Contrast className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-earth-900">Contraste</p>
                    <p className="text-xs text-earth-500">
                      {CONTRAST_LABELS[settings.contrast]}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    update({
                      ...settings,
                      contrast: (settings.contrast + 1) % CONTRAST_LEVELS,
                    })
                  }
                  className="rounded-lg bg-primary-700 px-3 py-2 text-sm font-bold text-white hover:bg-primary-800"
                >
                  Alterar
                </button>
              </div>
              <StepBar value={settings.contrast} max={CONTRAST_LEVELS} />
            </div>

            <button
              type="button"
              onClick={() => update({ ...DEFAULT_A11Y })}
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-earth-600 hover:text-primary-800"
            >
              <RotateCcw className="h-4 w-4" />
              Redefinir
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setPanelOpen((open) => !open)}
          className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-700 text-sm font-black tracking-tight text-white shadow-lg hover:bg-primary-800"
          aria-haspopup="dialog"
          aria-expanded={panelOpen}
          aria-controls={`${titleId}-painel`}
          title="Acessibilidade"
        >
          Aa
          <span className="sr-only">Abrir menu de acessibilidade</span>
        </button>
      </div>
    </A11yContext.Provider>
  );
}

export function A11yOpenLink({ className }: { className?: string }) {
  const { openPanel } = useA11y();
  return (
    <button type="button" onClick={openPanel} className={className}>
      Acessibilidade
    </button>
  );
}
