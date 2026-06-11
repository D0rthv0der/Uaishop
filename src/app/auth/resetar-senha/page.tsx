"use client";

import { useState } from "react";
import { resetPassword } from "@/app/actions/auth";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Tractor, ArrowRight, Eye, ArrowLeft } from "lucide-react";
import { Suspense } from "react";

function ResetForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  if (!token) {
    return (
      <div className="text-center p-6">
        <p className="text-red-600 font-bold mb-4">Token de recuperação inválido ou ausente.</p>
        <Link href="/auth/esqueci-senha" className="text-primary-700 hover:underline font-bold">Solicitar novo link</Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    formData.append("token", token as string);
    const result = await resetPassword(formData);

    if (result?.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setTimeout(() => {
        router.push("/auth/login");
      }, 3000);
    }
    setLoading(false);
  }

  if (success) {
    return (
      <div className="text-center p-6 space-y-4">
        <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
        </div>
        <h2 className="text-xl font-bold text-earth-900">Senha Alterada!</h2>
        <p className="text-earth-600">Sua senha foi redefinida com sucesso. Redirecionando para o login...</p>
      </div>
    );
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      {error && (
        <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
          {error}
        </div>
      )}

      <div className="relative">
        <label htmlFor="nova_senha" className="block text-sm font-bold text-earth-800 mb-1">Nova Senha *</label>
        <input
          id="nova_senha" name="nova_senha" type="password" required
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
          placeholder="••••••••"
        />
        <Eye className="absolute right-4 top-10 w-5 h-5 text-earth-400 cursor-pointer" />
      </div>

      <div className="relative">
        <label htmlFor="confirmacao" className="block text-sm font-bold text-earth-800 mb-1">Confirmar Nova Senha *</label>
        <input
          id="confirmacao" name="confirmacao" type="password" required
          className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
          placeholder="••••••••"
        />
        <Eye className="absolute right-4 top-10 w-5 h-5 text-earth-400 cursor-pointer" />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-all"
      >
        {loading ? "Salvando..." : "Redefinir Senha"} <ArrowRight className="w-5 h-5" />
      </button>
    </form>
  );
}

export default function ResetarSenhaPage() {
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
        <p className="text-earth-600 font-medium">Crie uma nova senha</p>
      </div>

      <div className="max-w-md w-full bg-white p-8 sm:p-10 rounded-2xl shadow-md border border-earth-200">
        <Suspense fallback={<div className="text-center text-earth-500">Carregando...</div>}>
          <ResetForm />
        </Suspense>

        <div className="mt-8 text-center">
          <Link href="/auth/login" className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Cancelar e voltar
          </Link>
        </div>
      </div>
    </div>
  );
}
