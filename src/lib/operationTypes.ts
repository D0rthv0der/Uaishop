function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const SERVICE_IMAGES: { match: string; image: string }[] = [
  { match: "preparo", image: "/images/hero-1.png" },
  { match: "plantio", image: "/images/hero-3.png" },
  { match: "colheita", image: "/images/hero-2.png" },
  { match: "transporte", image: "/images/hero-1.png" },
  { match: "pecuaria", image: "/images/home-hero-campo.png" },
  { match: "misto", image: "/images/hero-3.png" },
];

export function serviceOperationImage(nome: string) {
  const key = normalize(nome);
  return (
    SERVICE_IMAGES.find((item) => key.includes(item.match))?.image ??
    "/images/home-hero-campo.png"
  );
}
