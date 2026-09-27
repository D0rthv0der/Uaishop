import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function BrandStrip({
  items,
  size = "md",
}: {
  items: { nome: string; href: string; active?: boolean; logo_url?: string | null }[];
  size?: "md" | "lg";
}) {
  const large = size === "lg";

  return (
    <div>
      <span className="mb-2 block text-[11px] font-bold uppercase tracking-wide text-earth-500">
        Marcas
      </span>
      <div
        className={`flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pb-1 scrollbar-none ${
          large ? "-mx-4 gap-5 px-4 sm:mx-0 sm:gap-6 sm:px-0" : "-mx-1 gap-4 px-1 sm:mx-0 sm:gap-5 sm:px-0"
        }`}
      >
        {items.map((item) => (
          <Link
            key={item.nome}
            href={item.href}
            className={`flex shrink-0 snap-start flex-col items-center text-center ${
              large ? "w-[5.25rem] gap-2 sm:w-[5.75rem]" : "w-[4.5rem] gap-1.5"
            }`}
          >
            <span
              className={`flex items-center justify-center overflow-hidden rounded-full border bg-white shadow-sm transition hover:border-primary-400 hover:shadow-md ${
                large ? "h-20 w-20 p-2.5" : "h-16 w-16 p-2"
              } ${
                item.active
                  ? "border-primary-400 ring-2 ring-primary-100"
                  : "border-earth-200"
              }`}
            >
              <BrandLogo nome={item.nome} src={item.logo_url} className="h-full w-full object-contain" />
            </span>
            <span
              className={`font-bold uppercase leading-tight tracking-wide text-earth-800 ${
                large ? "text-xs" : "text-[11px]"
              }`}
            >
              {item.nome}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
