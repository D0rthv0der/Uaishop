"use client";

import { useState } from "react";
import { requestPasswordReset } from "@/app/actions/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { ResetShell } from "@/components/ResetShell";

export default function EsqueciSenhaPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await requestPasswordReset(new FormData(e.currentTarget));
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/auth/esqueci-senha/codigo");
      router.refresh();
    } catch {
      setError("Não foi possível enviar o código.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ResetShell subtitle="Trocar senha">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <h2 className="text-xl font-bold text-earth-900 mb-1">Esqueceu sua senha?</h2>
          <p className="text-earth-500 text-sm">Digite seu e-mail. Vamos mandar um código de 6 números para você.</p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="email" className="block text-sm font-bold text-earth-700 mb-1.5">E-mail *</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="seu@email.com"
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg shadow-sm disabled:opacity-70"
        >
          {loading ? "Enviando..." : "Enviar código"} <ArrowRight className="w-5 h-5" />
        </button>
      </form>
      <div className="mt-8 text-center">
        <Link href="/auth/login" className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900">
          <ArrowLeft className="w-4 h-4" /> Voltar para o login
        </Link>
      </div>
    </ResetShell>
  );
}
