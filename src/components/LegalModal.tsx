"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type Doc = "termos" | "privacidade";

export function LegalModal({
  open,
  doc,
  onClose,
}: {
  open: boolean;
  doc: Doc | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !doc) return null;

  const isTermos = doc === "termos";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 sm:p-8 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-lg text-earth-500 hover:bg-earth-100"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>
        <h2 className="text-2xl font-black text-earth-900 mb-2 pr-10">
          {isTermos ? "Termos de Uso" : "Política de Privacidade"}
        </h2>
        <p className="text-sm text-earth-500 mb-6">Última atualização: 10 de Junho de 2026</p>
        <div className="space-y-5 text-earth-700 leading-relaxed text-sm">
          {isTermos ? (
            <>
              <p>
                Ao acessar e utilizar o UaiShop, você concorda em cumprir e ficar vinculado aos termos e condições de uso. Se você não concordar com qualquer parte destes termos, não deverá utilizar nosso sistema.
              </p>
              <p>
                O UaiShop é uma plataforma destinada à intermediação da compra e venda de maquinário agrícola. É estritamente proibido o uso da plataforma para a publicação de conteúdo ilegal, ofensivo ou que infrinja direitos de terceiros.
              </p>
              <p>
                Os usuários são inteiramente responsáveis pela veracidade das informações fornecidas nos anúncios. O UaiShop não se responsabiliza pelas transações financeiras realizadas fora do ambiente do site.
              </p>
            </>
          ) : (
            <>
              <p>
                Coletamos informações pessoais que você nos fornece ao se registrar, como nome, e-mail, telefone e, opcionalmente, CPF/CNPJ.
              </p>
              <p>
                Suas informações são utilizadas para manter a funcionalidade do painel, personalizar a experiência e permitir o contato entre compradores e vendedores.
              </p>
              <p>
                O UaiShop não vende dados pessoais a terceiros. Nome e telefone só aparecem em anúncios que você publicar.
              </p>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full py-3 rounded-xl bg-primary-800 text-white font-bold hover:bg-primary-900"
        >
          Fechar e voltar ao cadastro
        </button>
      </div>
    </div>
  );
}
