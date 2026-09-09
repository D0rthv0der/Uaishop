import { brandInitials, brandLogoSrc } from "@/lib/brandLogo";

export function BrandLogo({
  nome,
  className = "h-12 w-12",
}: {
  nome: string;
  className?: string;
}) {
  const src = brandLogoSrc(nome);
  if (src) {
    return <img src={src} alt="" className={`object-contain ${className}`} />;
  }

  return (
    <span
      className={`flex items-center justify-center rounded-full bg-earth-100 text-xs font-black text-earth-700 ${className}`}
    >
      {brandInitials(nome)}
    </span>
  );
}
