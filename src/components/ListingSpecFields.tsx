export type ListingModelSpecs = {
  id: string;
  nome: string;
  ano: number;
  potencia: number;
  tracao: string;
  transmissao: string;
  combustivel: string;
};

const inputClass =
  "w-full rounded-lg border border-earth-300 px-4 py-3 outline-none transition-colors focus:border-primary-500 focus:ring-2 focus:ring-primary-500";
const lockedClass = `${inputClass} cursor-not-allowed bg-earth-100 text-earth-700`;

export function ListingSpecFields({
  specs,
  defaultAno,
}: {
  specs: ListingModelSpecs | null;
  defaultAno?: number;
}) {
  const ready = Boolean(specs);

  return (
    <>
      <div>
        <label htmlFor="ano_fabricacao" className="mb-1 block text-sm font-bold text-earth-800">
          Ano de fabricação *
        </label>
        <input
          key={specs?.id ?? "ano-vazio"}
          type="number"
          id="ano_fabricacao"
          name="ano_fabricacao"
          required
          min={1800}
          max={2030}
          disabled={!ready}
          defaultValue={defaultAno ?? specs?.ano ?? ""}
          placeholder="Ex: 2019"
          className={`${inputClass} bg-earth-50/50 disabled:cursor-not-allowed disabled:bg-earth-100`}
        />
      </div>

      <div>
        <label htmlFor="potencia_exibida" className="mb-1 block text-sm font-bold text-earth-800">
          Potência (cv) *
        </label>
        <input
          id="potencia_exibida"
          readOnly
          tabIndex={-1}
          value={specs ? String(specs.potencia) : ""}
          placeholder="Selecione o modelo"
          className={lockedClass}
        />
      </div>

      <div>
        <label htmlFor="tracao_exibida" className="mb-1 block text-sm font-bold text-earth-800">
          Tipo de tração *
        </label>
        <input
          id="tracao_exibida"
          readOnly
          tabIndex={-1}
          value={specs?.tracao ?? ""}
          placeholder="Selecione o modelo"
          className={lockedClass}
        />
      </div>

      <div>
        <label htmlFor="transmissao_exibida" className="mb-1 block text-sm font-bold text-earth-800">
          Tipo de transmissão *
        </label>
        <input
          id="transmissao_exibida"
          readOnly
          tabIndex={-1}
          value={specs?.transmissao ?? ""}
          placeholder="Selecione o modelo"
          className={lockedClass}
        />
      </div>

      <div>
        <label htmlFor="combustivel_exibido" className="mb-1 block text-sm font-bold text-earth-800">
          Tipo de combustível *
        </label>
        <input
          id="combustivel_exibido"
          readOnly
          tabIndex={-1}
          value={specs?.combustivel ?? ""}
          placeholder="Selecione o modelo"
          className={lockedClass}
        />
      </div>
    </>
  );
}
