export function Footer() {
  return (
    <footer className="bg-earth-900 text-earth-200 py-8 border-t border-earth-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <span className="text-xl font-bold tracking-tight text-accent-500">Uai<span className="text-white">Shop</span></span>
            <p className="mt-2 text-sm text-earth-400">
              A plataforma web de intermediação de anúncios de tratores agrícolas voltada a pequenos produtores rurais.
            </p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase">Links Úteis</h3>
            <ul className="mt-4 space-y-2 text-sm">
              <li><a href="#" className="hover:text-accent-500 transition-colors">Como funciona</a></li>
              <li><a href="#" className="hover:text-accent-500 transition-colors">Termos de Uso</a></li>
              <li><a href="#" className="hover:text-accent-500 transition-colors">Dicas de Compra Segura</a></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase">Contato</h3>
            <ul className="mt-4 space-y-2 text-sm text-earth-400">
              <li>contato@uaishop.com.br</li>
              <li>(64) 99999-9999</li>
            </ul>
          </div>
        </div>
        <div className="mt-8 border-t border-earth-800 pt-8 flex items-center justify-between">
          <p className="text-sm text-earth-400">
            &copy; {new Date().getFullYear()} UaiShop. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
