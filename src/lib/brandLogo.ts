export function brandSlug(nome: string) {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function brandInitials(nome: string) {
  const parts = nome.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

const BRAND_LOGOS: Record<string, string> = {
  "john-deere": "/images/marcas/john-deere.svg",
  mahindra: "/images/marcas/mahindra.svg",
  "case-ih": "/images/marcas/case-ih.png",
  "new-holland": "/images/marcas/new-holland.png",
  "massey-ferguson": "/images/marcas/massey-ferguson.webp",
  valtra: "/images/marcas/valtra.png",
  kubota: "/images/marcas/kubota.jpg",
  fendt: "/images/marcas/fendt.svg",
  claas: "/images/marcas/claas.svg",
  "deutz-fahr": "/images/marcas/deutz-fahr.svg",
};

export const HOME_BRAND_ORDER = [
  "John Deere",
  "Mahindra",
  "Case IH",
  "New Holland",
  "Massey Ferguson",
  "Valtra",
  "Kubota",
  "Fendt",
  "Claas",
  "Deutz-Fahr",
] as const;

export function brandLogoSrc(nome: string) {
  return BRAND_LOGOS[brandSlug(nome)] ?? null;
}

export function sortHomeBrands<T extends { nome: string }>(marcas: T[]) {
  const rank = new Map(HOME_BRAND_ORDER.map((nome, index) => [nome.toLowerCase(), index]));
  return [...marcas].sort((a, b) => {
    const ia = rank.get(a.nome.toLowerCase()) ?? 1000;
    const ib = rank.get(b.nome.toLowerCase()) ?? 1000;
    if (ia !== ib) return ia - ib;
    return a.nome.localeCompare(b.nome, "pt-BR");
  });
}
