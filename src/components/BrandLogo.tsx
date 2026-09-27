import { brandInitials, brandLogoSrc } from "@/lib/brandLogo";

export function BrandLogo({
  nome,
  src,
  className = "h-12 w-12",
}: {
  nome: string;
  src?: string | null;
  className?: string;
}) {
  const resolved = src || brandLogoSrc(nome);
  if (resolved) {
    return <img src={resolved} alt="" className={`object-contain ${className}`} />;
  }

  return (
    <span
      className={`flex items-center justify-center rounded-full bg-earth-100 text-xs font-black text-earth-700 ${className}`}
    >
      {brandInitials(nome)}
    </span>
  );
}
