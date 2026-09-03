"use client";

import { useState, Suspense } from "react";
import { loginAction } from "@/app/actions/auth";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { PasswordField } from "@/components/PasswordField";

function ResetSuccessNotice() {
  const params = useSearchParams();
  if (params.get("recuperada") !== "1") return null;
  return (
    <div className="bg-primary-50 border-l-4 border-primary-600 text-primary-800 p-4 rounded-md text-sm font-medium">
      Senha alterada com sucesso. Entre com a nova senha.
    </div>
  );
}

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = await loginAction(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      {/* Lado Esquerdo - Imagem Premium */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-earth-900 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40 z-10" />
        <img 
          src="/images/auth-bg.png" 
          alt="Trator em uma fazenda ao pôr do sol" 
          className="absolute inset-0 w-full h-full object-cover transform hover:scale-105 transition-transform duration-10000"
        />
        <div className="relative z-20 flex flex-col justify-between h-full p-12 text-white">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="bg-white/10 p-2 rounded-xl backdrop-blur-md border border-white/20 transition-all group-hover:bg-white/20">
              <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#f5f5f4" strokeWidth="8" fill="none" />
                <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
                <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
                <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#f5f5f4" strokeWidth="16" strokeLinecap="round" fill="none" />
              </svg>
            </div>
            <span className="text-3xl font-black tracking-tight text-white drop-shadow-sm" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
              UaiShop
            </span>
          </Link>
          
          <div className="mb-8">
            <div className="inline-block px-3 py-1 bg-primary-500/20 backdrop-blur-md border border-primary-400/30 text-primary-100 rounded-full text-sm font-semibold mb-6">
              O Maior Portal do Agro
            </div>
            <h1 className="text-5xl font-extrabold mb-6 leading-tight drop-shadow-lg">
              A força do agronegócio,<br/>na palma da sua mão.
            </h1>
            <p className="text-xl text-white/90 max-w-lg font-medium drop-shadow">
              Conectando produtores rurais às melhores oportunidades em maquinário agrícola de todo o Brasil.
            </p>
          </div>
        </div>
      </div>

      {/* Lado Direito - Formulário */}
      <div className="flex-1 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-earth-50">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="text-center lg:text-left mb-10">
            {/* Mobile Logo */}
            <Link href="/" className="lg:hidden flex items-center justify-center gap-2 mb-8">
              <svg width="32" height="32" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#d6d3d1" strokeWidth="8" fill="none" />
                <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
                <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
                <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#84cc16" strokeWidth="16" strokeLinecap="round" fill="none" />
              </svg>
              <span className="text-3xl font-black tracking-tight text-primary-600" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                UaiShop
              </span>
            </Link>

            <h2 className="text-4xl font-extrabold text-earth-900 tracking-tight mb-2">Bem-vindo de volta</h2>
            <p className="text-earth-600 text-lg">
              Ainda não tem conta?{" "}
              <Link href="/auth/register" className="font-bold text-primary-700 hover:text-primary-600 transition-colors underline decoration-primary-300 underline-offset-4">
                Crie agora mesmo
              </Link>
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <Suspense>
              <ResetSuccessNotice />
            </Suspense>
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md text-sm font-medium animate-in fade-in slide-in-from-top-2">
                {error}
              </div>
            )}
            
            <div className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-bold text-earth-800 mb-1.5">
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="seu@email.com"
                />
              </div>
              <PasswordField
                id="senha"
                name="senha"
                label="Senha"
                required
                placeholder="••••••••"
                className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm pr-12"
                labelExtra={
                  <Link href="/auth/esqueci-senha" className="text-sm font-bold text-primary-600 hover:text-primary-800 transition-colors">
                    Esqueceu a senha?
                  </Link>
                }
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-primary-700 hover:bg-primary-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-all shadow-md hover:shadow-lg active:scale-[0.98]"
              >
                {loading ? "Autenticando..." : "Entrar no Painel"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
