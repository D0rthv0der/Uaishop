"use client";

import { useEffect, useRef, useState } from "react";
import { Clock, Search, X } from "lucide-react";
import {
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistory,
} from "@/lib/searchHistory";
import { storeFieldClass } from "@/components/storefrontUi";

export function SearchField({
  name = "q",
  value,
  defaultValue,
  onChange,
  onPick,
  placeholder = "Buscar marca, modelo ou cidade",
  variant = "default",
}: {
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onPick?: (query: string) => void;
  placeholder?: string;
  variant?: "default" | "hero";
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  useEffect(() => {
    setHistory(readSearchHistory());
  }, []);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function pick(query: string) {
    onChange?.(query);
    setOpen(false);
    onPick?.(query);
  }

  function removeItem(query: string) {
    setHistory(removeSearchHistory(query));
  }

  function clearAll() {
    clearSearchHistory();
    setHistory([]);
    setOpen(false);
  }

  const isHero = variant === "hero";

  return (
    <div ref={rootRef} className="relative">
      {isHero ? null : (
        <Search className="pointer-events-none absolute top-1/2 left-3 z-10 h-4 w-4 -translate-y-1/2 text-earth-400" />
      )}
      <input
        type="text"
        name={name}
        value={value}
        defaultValue={defaultValue}
        autoComplete="off"
        placeholder={placeholder}
        className={
          isHero
            ? "hero-search-input h-11 w-full appearance-none border-0 bg-transparent px-1 text-base text-earth-900 shadow-none ring-0 outline-none placeholder:text-earth-400"
            : `${storeFieldClass} pl-10`
        }
        onChange={(event) => onChange?.(event.target.value)}
        onFocus={() => {
          const items = readSearchHistory();
          setHistory(items);
          if (items.length > 0) setOpen(true);
        }}
      />
      {open && history.length > 0 && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 rounded-2xl border border-earth-200 bg-white p-2 shadow-lg">
          <div className="flex items-center justify-between px-2 py-1.5">
            <p className="text-sm font-bold text-earth-900">Buscas recentes</p>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs font-bold text-earth-500 hover:text-primary-800"
            >
              Limpar
            </button>
          </div>
          <ul>
            {history.map((item) => (
              <li key={item}>
                <div className="flex items-center rounded-lg hover:bg-earth-50">
                  <button
                    type="button"
                    onClick={() => pick(item)}
                    className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2.5 text-left text-sm text-earth-800"
                  >
                    <Clock className="h-4 w-4 shrink-0 text-earth-400" />
                    <span className="truncate">{item}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    className="mr-1 flex h-8 w-8 items-center justify-center rounded-lg text-earth-400 hover:bg-earth-100 hover:text-earth-700"
                    aria-label={`Remover ${item} do histórico`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
