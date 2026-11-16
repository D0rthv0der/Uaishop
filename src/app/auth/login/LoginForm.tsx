"use client";

import { useState, Suspense } from "react";
import { loginAction } from "@/app/actions/auth";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { PasswordField } from "@/components/PasswordField";
import { AuthShowcase } from "@/components/AuthShowcase";
import { LogoMark } from "@/components/LogoMark";
import { safeNextPath } from "@/lib/safeNextPath";

function LoginNotices() {
  const params = useSearchParams();
  if (params.get("recuperada") === "1") {
    return (
      <div className="bg-primary-50 border-l-4 border-primary-600 text-primary-800 p-4 rounded-md text-sm font-medium">
        Senha alterada com sucesso. Entre com a nova senha.
      </div>
    );
  }
  if (params.get("aviso") === "sessao") {
    return (
      <div className="border-l-4 border-accent-500 bg-amber-50 p-4 rounded-md text-sm font-medium text-earth-800">
        Sua sessão expirou ou não tem mais permissão. Entre novamente para continuar.
      </div>
    );
  }
  return null;
}

function LoginNextField() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  if (!next) return null;
  return <input type="hidden" name="next" value={next} />;
}

function RegisterLink() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const href = next
    ? `/auth/register?next=${encodeURIComponent(next)}`
    : "/auth/register";
  return (
    <Link
      href={href}
      className="font-bold text-primary-700 underline decoration-primary-300 underline-offset-4 hover:text-primary-600"
    >
      Cadastre-se
    </Link>
  );
}

export default function LoginForm() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    try {
      const result = await loginAction(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }
      if (result && "ok" in result && result.ok) {
        // Navegação completa: evita redirect de prefetch antigo (login fantasma).
        window.location.assign(result.next);
        return;
      }
      setError("Não foi possível entrar agora. Tente de novo.");
      setLoading(false);
    } catch {
      setError("Não foi possível entrar agora. Tente de novo.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-white">
      <AuthShowcase />

      <div className="flex flex-1 flex-col justify-center bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-10 text-center">
            <div className="mb-6 flex justify-center">
              <LogoMark size={48} />
            </div>
            <h2 className="mb-2 text-2xl font-extrabold tracking-tight text-earth-900 sm:text-4xl">
              Entrar na conta
            </h2>
            <p className="text-sm text-earth-600 sm:whitespace-nowrap sm:text-base">
              Ainda não tem conta?{" "}
              <Suspense fallback={<span className="font-bold text-primary-700">Cadastre-se</span>}>
                <RegisterLink />
              </Suspense>
              . Anunciar é grátis.
            </p>
          </div>

          <form className="space-y-6" method="post" onSubmit={handleSubmit}>
            <button type="submit" tabIndex={-1} className="sr-only">
              Entrar
            </button>
            <Suspense>
              <LoginNextField />
              <LoginNotices />
            </Suspense>
            {error && (
              <div className="animate-in fade-in slide-in-from-top-2 rounded-md border-l-4 border-red-500 bg-red-50 p-4 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-bold text-earth-800">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="block w-full appearance-none rounded-xl border border-earth-300 bg-white px-4 py-3.5 text-earth-900 shadow-sm placeholder-earth-400 transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:outline-none sm:text-sm"
                  placeholder="seu@email.com"
                />
              </div>
              <PasswordField
                id="senha"
                name="senha"
                label="Senha"
                required
                placeholder="••••••••"
                className="block w-full appearance-none rounded-xl border border-earth-300 bg-white px-4 py-3.5 pr-12 text-earth-900 shadow-sm placeholder-earth-400 transition-all focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:outline-none sm:text-sm"
                labelExtra={
                  <Link
                    href="/auth/esqueci-senha"
                    className="text-sm font-bold text-primary-600 hover:text-primary-800"
                  >
                    Esqueceu sua senha?
                  </Link>
                }
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="group relative flex w-full justify-center rounded-xl border border-transparent bg-primary-800 px-4 py-3.5 text-sm font-bold text-white shadow-md transition-all hover:bg-primary-900 hover:shadow-lg focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 focus:outline-none active:scale-[0.98] disabled:opacity-70"
              >
                {loading ? "Entrando..." : "Entrar"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
