"use client";

import { useState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import Link from "next/link";
import { Tractor, Mail, ArrowRight, ArrowLeft } from "lucide-react";

export default function EsqueciSenhaPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successLink, setSuccessLink] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessLink("");

    const formData = new FormData(e.currentTarget);
    const result = await requestPasswordReset(formData);

    if (result?.error) {
      setError(result.error);
    } else if (result?.success) {
      setSuccessLink("true");
    }
    setLoading(false);
  }

  return (
    <div className="flex-grow flex flex-col items-center justify-center bg-earth-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="mb-8 text-center flex flex-col items-center">
        <Link href="/" className="flex items-center gap-2 mb-4">
          <svg width="48" height="48" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
            <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#d6d3d1" strokeWidth="8" fill="none" />
            <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
            <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
            <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#84cc16" strokeWidth="16" strokeLinecap="round" fill="none" />
          </svg>
          <span className="text-4xl font-black tracking-tight text-primary-600" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            UaiShop
          </span>
        </Link>
        <p className="text-earth-600 font-medium">Recuperação de Acesso</p>
      </div>

      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl shadow-md border border-earth-200">
        <h2 className="text-xl font-bold text-earth-900 mb-2">Esqueceu sua senha?</h2>
        <p className="text-earth-500 text-sm mb-6">
          Digite o e-mail cadastrado na sua conta e enviaremos um link seguro para redefinição da sua senha.
        </p>

        {error && (
          <div className="mb-6 bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
            {error}
          </div>
        )}

        {successLink ? (
          <div className="bg-primary-50 border border-primary-200 p-6 rounded-xl text-center space-y-4">
            <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-2">
              <Mail className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-earth-900">E-mail Enviado!</h3>
            <p className="text-earth-600">
              Se o endereço existir no nosso sistema, enviamos um link seguro de recuperação para você.
            </p>
            <p className="text-sm font-bold text-accent-600">
              Verifique sua caixa de entrada e também a pasta de Spam.
            </p>
          </div>
        ) : (
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-sm font-bold text-earth-800 mb-1">E-mail Cadastrado</label>
              <div className="relative">
                <input
                  id="email" name="email" type="email" required
                  className="w-full pl-11 pr-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                  placeholder="exemplo@email.com"
                />
                <Mail className="absolute left-4 top-3.5 w-5 h-5 text-earth-400" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-all"
            >
              {loading ? "Processando..." : "Enviar link de recuperação"} <ArrowRight className="w-5 h-5" />
            </button>
          </form>
        )}

        <div className="mt-8 text-center">
          <Link href="/auth/login" className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Voltar para o Login
          </Link>
        </div>
      </div>
    </div>
  );
}
