"use client";

import { useState } from "react";
import { resetPassword } from "@/app/actions/auth";
import Link from "next/link";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { PasswordField } from "@/components/PasswordField";
import { ResetShell } from "@/components/ResetShell";
import { MIN_PASSWORD_LENGTH } from "@/lib/validations";

function keepsNavigation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

export function NovaSenhaForm({ origem }: { origem?: "perfil" }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await resetPassword(new FormData(e.currentTarget));
      if (result?.error) setError(result.error);
    } catch (error) {
      if (keepsNavigation(error)) throw error;
      setError("Não foi possível salvar a senha nova.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ResetShell subtitle="Trocar senha">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <h2 className="text-xl font-bold text-earth-900 mb-1">Crie uma nova senha</h2>
          <p className="text-earth-500 text-sm">Agora escolha a senha nova.</p>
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
          minLength={MIN_PASSWORD_LENGTH}
          placeholder="••••••••"
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50 pr-12"
        />
        <PasswordField
          id="confirmacao"
          name="confirmacao"
          label="Confirmar nova senha *"
          required
          minLength={MIN_PASSWORD_LENGTH}
          placeholder="••••••••"
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50 pr-12"
        />

        <button
          type="submit"
          disabled={loading}
          className="w-full flex justify-center items-center gap-2 py-3.5 px-4 rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg disabled:opacity-70"
        >
          {loading ? "Salvando..." : "Salvar senha nova"} <ArrowRight className="w-5 h-5" />
        </button>
      </form>
      <div className="mt-8 text-center">
        <Link
          href={origem === "perfil" ? "/perfil" : "/auth/login"}
          className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {origem === "perfil" ? "Voltar ao perfil" : "Cancelar e voltar"}
        </Link>
      </div>
    </ResetShell>
  );
}
