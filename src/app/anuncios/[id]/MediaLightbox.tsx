"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  X,
  ZoomIn,
} from "lucide-react";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

type LightboxImage = {
  id: string;
  src: string;
  alt: string;
};

export function MediaLightbox({
  images,
  startIndex,
  open,
  onClose,
}: {
  images: LightboxImage[];
  startIndex: number;
  open: boolean;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(startIndex);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [gesturing, setGesturing] = useState(false);
  const [openedFrom, setOpenedFrom] = useState({ open, startIndex });
  if (openedFrom.open !== open || openedFrom.startIndex !== startIndex) {
    setOpenedFrom({ open, startIndex });
    if (open) {
      setIndex(startIndex);
      setScale(1);
      setOffset({ x: 0, y: 0 });
      setGesturing(false);
    }
  }
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const pinchRef = useRef<{
    startDistance: number;
    startScale: number;
  } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const current = images[index] ?? images[0];

  const resetView = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
    setGesturing(false);
    dragRef.current = null;
    pinchRef.current = null;
  }, []);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") {
        setIndex((value) => (value - 1 + images.length) % images.length);
        resetView();
      }
      if (event.key === "ArrowRight") {
        setIndex((value) => (value + 1) % images.length);
        resetView();
      }
      if (event.key === "+" || event.key === "=") {
        setScale((value) => Math.min(MAX_SCALE, Number((value + 0.25).toFixed(2))));
      }
      if (event.key === "-" || event.key === "_") {
        setScale((value) => {
          const next = Math.max(MIN_SCALE, Number((value - 0.25).toFixed(2)));
          if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
          return next;
        });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, images.length, resetView]);

  function clampScale(value: number) {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
  }

  function zoomBy(delta: number) {
    setScale((value) => {
      const next = clampScale(Number((value + delta).toFixed(2)));
      if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
      return next;
    });
  }

  useEffect(() => {
    if (!open) return;
    const stage = stageRef.current;
    if (!stage) return;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.2 : -0.2;
      setScale((value) => {
        const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, Number((value + delta).toFixed(2))));
        if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
        return next;
      });
    }
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [open]);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    if (scale <= MIN_SCALE) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setGesturing(true);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setOffset({
      x: drag.originX + (event.clientX - drag.startX),
      y: drag.originY + (event.clientY - drag.startY),
    });
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null;
      setGesturing(false);
    }
  }

  function distance(
    a: { clientX: number; clientY: number },
    b: { clientX: number; clientY: number }
  ) {
    const dx = a.clientX - b.clientX;
    const dy = a.clientY - b.clientY;
    return Math.hypot(dx, dy);
  }

  function onTouchStart(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2) {
      setGesturing(true);
      pinchRef.current = {
        startDistance: distance(event.touches[0], event.touches[1]),
        startScale: scale,
      };
      dragRef.current = null;
      return;
    }
    if (event.touches.length === 1 && scale > MIN_SCALE) {
      setGesturing(true);
      const touch = event.touches[0];
      dragRef.current = {
        pointerId: -1,
        startX: touch.clientX,
        startY: touch.clientY,
        originX: offset.x,
        originY: offset.y,
      };
    }
  }

  function onTouchMove(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length === 2 && pinchRef.current) {
      event.preventDefault();
      const nextDistance = distance(event.touches[0], event.touches[1]);
      const ratio = nextDistance / Math.max(1, pinchRef.current.startDistance);
      const next = clampScale(pinchRef.current.startScale * ratio);
      setScale(next);
      if (next === MIN_SCALE) setOffset({ x: 0, y: 0 });
      return;
    }
    if (event.touches.length === 1 && dragRef.current && scale > MIN_SCALE) {
      event.preventDefault();
      const touch = event.touches[0];
      setOffset({
        x: dragRef.current.originX + (touch.clientX - dragRef.current.startX),
        y: dragRef.current.originY + (touch.clientY - dragRef.current.startY),
      });
    }
  }

  function onTouchEnd(event: React.TouchEvent<HTMLDivElement>) {
    if (event.touches.length < 2) pinchRef.current = null;
    if (event.touches.length === 0) {
      dragRef.current = null;
      setGesturing(false);
    }
  }

  function go(delta: number) {
    setIndex((value) => (value + delta + images.length) % images.length);
    resetView();
  }

  if (!open || !current || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-black/92 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
      role="dialog"
      aria-modal="true"
      aria-label="Ampliar foto"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 px-3 py-3 text-white sm:px-5">
        <p className="min-w-0 truncate text-sm font-medium">
          Foto {index + 1} de {images.length}
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => zoomBy(-0.35)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            aria-label="Diminuir zoom"
          >
            <Minus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => zoomBy(0.35)}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
            aria-label="Aumentar zoom"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className="relative min-h-0 flex-1 touch-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onDoubleClick={() => {
          if (scale > MIN_SCALE) {
            resetView();
            return;
          }
          setScale(2);
        }}
      >
        <img
          src={current.src}
          alt={current.alt}
          draggable={false}
          className="absolute top-1/2 left-1/2 max-h-full max-w-full select-none object-contain"
          style={{
            transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
            cursor: scale > 1 ? "grab" : "zoom-in",
            transition: gesturing ? "none" : "transform 120ms ease-out",
          }}
        />

        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onClose();
          }}
          onPointerDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
          className="absolute top-3 right-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white text-earth-900 shadow-lg hover:bg-earth-100 sm:top-4 sm:right-4"
          aria-label="Fechar imagem"
          title="Fechar"
        >
          <X className="h-6 w-6" strokeWidth={2.5} />
        </button>

        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              className="absolute top-1/2 left-2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white sm:left-4"
              aria-label="Foto anterior"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="absolute top-1/2 right-2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white sm:right-4"
              aria-label="Próxima foto"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          </>
        ) : null}
      </div>

      <p className="px-4 py-3 text-center text-xs text-white/70 sm:text-sm">
        No celular: pinça para ampliar. No computador: role o mouse ou use +/−.
      </p>
    </div>,
    document.body,
  );
}

export function ZoomHint() {
  return (
    <span className="pointer-events-none absolute right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1.5 text-xs font-medium text-white">
      <ZoomIn className="h-3.5 w-3.5" />
      Ampliar
    </span>
  );
}
