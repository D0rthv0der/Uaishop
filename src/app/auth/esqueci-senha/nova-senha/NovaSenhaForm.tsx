"use client";

import { useState } from "react";
import { resetPassword } from "@/app/actions/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Check } from "lucide-react";
import { PasswordField } from "@/components/PasswordField";
import { ResetShell } from "@/components/ResetShell";

export function NovaSenhaForm() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await resetPassword(new FormData(e.currentTarget));
    if (result?.error) {
      setError(result.error);
      setLoading(false);
      return;
    }
    setOk(true);
    setTimeout(() => router.push("/auth/login"), 2500);
  }

  return (
    <ResetShell subtitle="Recuperação de senha">
      {ok ? (
        <div className="text-center space-y-4">
          <div className="w-16 h-16 bg-primary-100 text-primary-700 rounded-full flex items-center justify-center mx-auto">
            <Check className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-earth-900">Senha alterada</h2>
          <p className="text-earth-600 text-sm">Redirecionando para o login...</p>
        </div>
      ) : (
        <form className="space-y-6" onSubmit={handleSubmit}>
          <div>
            <h2 className="text-xl font-bold text-earth-900 mb-1">Crie uma nova senha</h2>
            <p className="text-earth-500 text-sm">O código foi confirmado. Defina a senha nova da conta.</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
              {error}
            </div>
          )}

          <PasswordField
            id="nova_senha"
            name="nova_senha"
            label="Nova senha *"
            required
            minLength={6}
            placeholder="••••••••"
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50 pr-12"
          />
          <PasswordField
            id="confirmacao"
            name="confirmacao"
            label="Confirmar nova senha *"
            required
            minLength={6}
            placeholder="••••••••"
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50 pr-12"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center gap-2 py-3.5 px-4 rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg disabled:opacity-70"
          >
            {loading ? "Salvando..." : "Redefinir senha"} <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      )}
      {!ok && (
        <div className="mt-8 text-center">
          <Link href="/auth/login" className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900">
            <ArrowLeft className="w-4 h-4" /> Cancelar e voltar
          </Link>
        </div>
      )}
    </ResetShell>
  );
}
