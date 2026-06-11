import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function TermosPage() {
  return (
    <div className="bg-earth-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-earth-200">
        
        <Link href="/auth/register" className="inline-flex items-center gap-2 text-earth-500 hover:text-earth-800 font-medium mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>

        <h1 className="text-3xl font-black text-earth-900 mb-6">Termos de Uso</h1>
        <p className="text-sm text-earth-500 mb-8">Última atualização: 10 de Junho de 2026</p>

        <div className="space-y-6 text-earth-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">1. Aceitação dos Termos</h2>
            <p>Ao acessar e utilizar o UaiShop, você concorda em cumprir e ficar vinculado aos seguintes termos e condições de uso. Se você não concordar com qualquer parte destes termos, não deverá utilizar nosso sistema.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">2. Uso da Plataforma</h2>
            <p>O UaiShop é uma plataforma destinada à intermediação da compra e venda de maquinário agrícola. É estritamente proibido o uso da plataforma para a publicação de conteúdo ilegal, ofensivo ou que infrinja direitos de terceiros.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">3. Responsabilidade dos Usuários</h2>
            <p>Os usuários são inteiramente responsáveis pela veracidade das informações fornecidas nos anúncios (modelos, horas de uso, valores, etc.). O UaiShop não se responsabiliza pelas transações financeiras realizadas fora do ambiente do site.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">4. Modificações no Serviço</h2>
            <p>Reservamo-nos o direito de modificar ou descontinuar o serviço (ou qualquer parte dele) a qualquer momento, com ou sem aviso prévio.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
