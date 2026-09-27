export const A11Y_STORAGE_KEY = "uaishop-a11y";

export const FONT_LEVELS = 4;
export const CONTRAST_LEVELS = 3;

export type A11ySettings = {
  font: number;
  contrast: number;
};

export const DEFAULT_A11Y: A11ySettings = {
  font: 0,
  contrast: 0,
};

export const FONT_LABELS = ["Padrão", "Médio", "Grande", "Maior"] as const;
export const CONTRAST_LABELS = ["Padrão", "Reforçado", "Alto"] as const;

export const A11Y_BOOTSTRAP_SCRIPT = `(function(){try{var s=JSON.parse(localStorage.getItem("${A11Y_STORAGE_KEY}")||"null");if(!s)return;var h=document.documentElement;h.classList.remove("a11y-font-1","a11y-font-2","a11y-font-3","a11y-contrast-1","a11y-contrast-2");if(s.font>0)h.classList.add("a11y-font-"+s.font);if(s.contrast>0)h.classList.add("a11y-contrast-"+s.contrast);}catch(e){}})();`;

function clamp(value: number, max: number) {
  if (!Number.isFinite(value)) return 0;
  return Math.min(max, Math.max(0, Math.round(value)));
}

export function normalizeA11y(value: unknown): A11ySettings {
  if (!value || typeof value !== "object") return { ...DEFAULT_A11Y };
  const raw = value as Partial<A11ySettings>;
  return {
    font: clamp(Number(raw.font), FONT_LEVELS - 1),
    contrast: clamp(Number(raw.contrast), CONTRAST_LEVELS - 1),
  };
}

export function readA11y(): A11ySettings {
  try {
    const raw = localStorage.getItem(A11Y_STORAGE_KEY);
    return normalizeA11y(raw ? JSON.parse(raw) : null);
  } catch {
    return { ...DEFAULT_A11Y };
  }
}

export function saveA11y(settings: A11ySettings) {
  localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(settings));
}

export function applyA11y(settings: A11ySettings) {
  const html = document.documentElement;
  for (let i = 1; i < FONT_LEVELS; i += 1) {
    html.classList.toggle(`a11y-font-${i}`, settings.font === i);
  }
  for (let i = 1; i < CONTRAST_LEVELS; i += 1) {
    html.classList.toggle(`a11y-contrast-${i}`, settings.contrast === i);
  }
}
