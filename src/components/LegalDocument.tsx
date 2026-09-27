export type LegalDoc = "termos" | "privacidade";

export function legalTitle(doc: LegalDoc) {
  return doc === "termos" ? "Termos de Uso" : "Política de Privacidade";
}

export function LegalDocument({ doc }: { doc: LegalDoc }) {
  if (doc === "termos") {
    return (
      <div className="space-y-6 text-earth-700 leading-relaxed">
        <section>
          <h3 className="text-lg font-bold text-earth-900 mb-2">1. Aceitação dos Termos</h3>
          <p>
            Ao acessar e utilizar o UaiShop, você concorda em cumprir e ficar
            vinculado aos seguintes termos e condições de uso. Se você não
            concordar com qualquer parte destes termos, não deverá utilizar
            nosso sistema.
          </p>
        </section>
        <section>
          <h3 className="text-lg font-bold text-earth-900 mb-2">2. Uso da Plataforma</h3>
          <p>
            O UaiShop é uma plataforma destinada à intermediação da compra e
            venda de maquinário agrícola. É estritamente proibido o uso da
            plataforma para a publicação de conteúdo ilegal, ofensivo ou que
            infrinja direitos de terceiros.
          </p>
        </section>
        <section>
          <h3 className="text-lg font-bold text-earth-900 mb-2">
            3. Responsabilidade dos Usuários
          </h3>
          <p>
            Os usuários são inteiramente responsáveis pela veracidade das
            informações fornecidas nos anúncios (modelos, horas de uso, valores,
            etc.). O UaiShop não se responsabiliza pelas transações financeiras
            realizadas fora do ambiente do site.
          </p>
        </section>
        <section>
          <h3 className="text-lg font-bold text-earth-900 mb-2">4. Modificações no Serviço</h3>
          <p>
            Reservamo-nos o direito de modificar ou descontinuar o serviço (ou
            qualquer parte dele) a qualquer momento, com ou sem aviso prévio.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-earth-700 leading-relaxed">
      <section>
        <h3 className="text-lg font-bold text-earth-900 mb-2">1. Coleta de Informações</h3>
        <p>
          Coletamos informações pessoais que você nos fornece voluntariamente ao
          se registrar no UaiShop, como seu nome, endereço de e-mail, telefone e
          opcionalmente seu CPF/CNPJ para fins de verificação de conta.
        </p>
      </section>
      <section>
        <h3 className="text-lg font-bold text-earth-900 mb-2">2. Uso das Informações</h3>
        <p>
          Suas informações são utilizadas estritamente para manter a
          funcionalidade do seu painel, personalizar sua experiência, e permitir
          o contato entre compradores e vendedores de maquinário agrícola de
          forma segura.
        </p>
      </section>
      <section>
        <h3 className="text-lg font-bold text-earth-900 mb-2">3. Compartilhamento de Dados</h3>
        <p>
          O UaiShop leva sua privacidade a sério e não vende ou comercializa
          seus dados pessoais para terceiros sob nenhuma circunstância. Apenas
          dados essenciais (como seu nome e telefone) serão exibidos em anúncios
          que você decidir publicar voluntariamente.
        </p>
      </section>
      <section>
        <h3 className="text-lg font-bold text-earth-900 mb-2">4. Segurança</h3>
        <p>
          Implementamos medidas de segurança rígidas (incluindo senhas
          criptografadas por Hash) para manter a segurança das suas informações
          pessoais e assegurar que nenhum acesso não autorizado ocorra.
        </p>
      </section>
    </div>
  );
}
