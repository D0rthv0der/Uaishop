import Link from "next/link";
import { serviceOperationImage } from "@/lib/operationTypes";

export function OperationTypeCards({
  servicos,
}: {
  servicos: { nome: string }[];
}) {
  if (servicos.length === 0) return null;

  return (
    <section>
      <h2 className="text-xl font-extrabold text-earth-900 sm:text-2xl">
        Por tipo de operação
      </h2>
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
        {servicos.map((servico) => (
          <Link
            key={servico.nome}
            href={`/tratores?tipo_servico=${encodeURIComponent(servico.nome)}`}
            className="group relative block aspect-[5/4] overflow-hidden rounded-2xl lg:aspect-[4/5]"
          >
            <img
              src={serviceOperationImage(servico.nome)}
              alt={servico.nome}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-x-0 bottom-0 bg-black/45 px-3 py-2.5">
              <span className="block text-left text-xs font-extrabold tracking-wide text-white uppercase sm:text-sm">
                {servico.nome}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
