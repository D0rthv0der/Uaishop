import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function HomeBrands({
  items,
}: {
  items: { nome: string; href: string }[];
}) {
  if (items.length === 0) return null;

  return (
    <section>
      <h2 className="text-xl font-extrabold text-earth-900 sm:text-2xl">Marcas</h2>
      <div className="mt-8 grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((item) => (
          <Link
            key={item.nome}
            href={item.href}
            className="flex flex-col items-center gap-3 text-center"
          >
            <BrandLogo nome={item.nome} className="h-14 w-28" />
            <span className="text-xs font-extrabold tracking-wide text-earth-900 uppercase sm:text-sm">
              {item.nome}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
