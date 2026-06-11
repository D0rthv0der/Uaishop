import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function PrivacidadePage() {
  return (
    <div className="bg-earth-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto bg-white p-8 sm:p-12 rounded-2xl shadow-sm border border-earth-200">
        
        <Link href="/auth/register" className="inline-flex items-center gap-2 text-earth-500 hover:text-earth-800 font-medium mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>

        <h1 className="text-3xl font-black text-earth-900 mb-6">Política de Privacidade</h1>
        <p className="text-sm text-earth-500 mb-8">Última atualização: 10 de Junho de 2026</p>

        <div className="space-y-6 text-earth-700 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">1. Coleta de Informações</h2>
            <p>Coletamos informações pessoais que você nos fornece voluntariamente ao se registrar no UaiShop, como seu nome, endereço de e-mail, telefone e opcionalmente seu CPF/CNPJ para fins de verificação de conta.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">2. Uso das Informações</h2>
            <p>Suas informações são utilizadas estritamente para manter a funcionalidade do seu painel, personalizar sua experiência, e permitir o contato entre compradores e vendedores de maquinário agrícola de forma segura.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">3. Compartilhamento de Dados</h2>
            <p>O UaiShop leva sua privacidade a sério e não vende ou comercializa seus dados pessoais para terceiros sob nenhuma circunstância. Apenas dados essenciais (como seu nome e telefone) serão exibidos em anúncios que você decidir publicar voluntariamente.</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-earth-900 mb-3">4. Segurança</h2>
            <p>Implementamos medidas de segurança rígidas (incluindo senhas criptografadas por Hash) para manter a segurança das suas informações pessoais e assegurar que nenhum acesso não autorizado ocorra.</p>
          </section>
        </div>
      </div>
    </div>
  );
}
