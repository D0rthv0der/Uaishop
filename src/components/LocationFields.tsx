type EstadoOption = { uf: string; nome: string };

export default function LocationFields({
  estados,
  defaultUf,
  defaultCidade,
}: {
  estados: EstadoOption[];
  defaultUf?: string;
  defaultCidade?: string;
}) {
  return (
    <>
      <div>
        <label htmlFor="estado_uf" className="block text-sm font-bold text-earth-800 mb-1">
          Estado *
        </label>
        <select
          id="estado_uf"
          name="estado_uf"
          required
          defaultValue={defaultUf || ""}
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-colors"
        >
          <option value="">Selecione o estado</option>
          {estados.map((e) => (
            <option key={e.uf} value={e.uf}>
              {e.uf} — {e.nome}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="cidade" className="block text-sm font-bold text-earth-800 mb-1">
          Cidade *
        </label>
        <input
          type="text"
          id="cidade"
          name="cidade"
          required
          defaultValue={defaultCidade || ""}
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
          maxLength={80}
          placeholder="Ex: Rio Verde"
        />
      </div>
    </>
  );
}
