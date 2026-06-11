"use client";

import { useState } from "react";
import { registerAction } from "@/app/actions/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Tractor, Camera, Pencil, Eye, ArrowRight } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const senha = formData.get("senha") as string;
    const confirmacao = formData.get("confirmacao") as string;

    if (senha !== confirmacao) {
      setError("As senhas não coincidem.");
      setLoading(false);
      return;
    }

    const result = await registerAction(formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    } else {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="flex-grow flex flex-col items-center justify-center bg-earth-50 py-12 px-4 sm:px-6 lg:px-8">
      
      <div className="mb-8 text-center">
        <div className="flex justify-center mb-4">
          <div className="w-12 h-12 bg-primary-700 rounded-full flex items-center justify-center text-white shadow-sm">
            <Tractor className="w-6 h-6" />
          </div>
        </div>
        <h1 className="text-3xl font-black tracking-tight text-primary-800 mb-1">
          UAI<span className="text-accent-500">Shop</span>
        </h1>
        <p className="text-earth-600 font-medium">Crie sua conta para acessar o portal de gestão.</p>
      </div>

      <div className="max-w-2xl w-full bg-white p-8 sm:p-10 rounded-2xl shadow-md border border-earth-200">
        
        <form className="space-y-6" onSubmit={handleSubmit}>
          
          {/* Profile Photo Placeholder */}
          <div className="flex flex-col items-center justify-center mb-8">
            <div className="w-24 h-24 bg-earth-100 rounded-full flex items-center justify-center text-earth-400 border-2 border-dashed border-earth-300 relative cursor-pointer hover:bg-earth-200 transition-colors">
              <Camera className="w-8 h-8" />
              <div className="absolute bottom-0 right-0 bg-primary-700 text-white p-1.5 rounded-full shadow-sm">
                <Pencil className="w-3 h-3" />
              </div>
            </div>
            <span className="text-sm font-bold text-earth-600 mt-3">Foto de Perfil (Opcional)</span>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label htmlFor="nome" className="block text-sm font-bold text-earth-800 mb-1">Nome Completo *</label>
              <input
                id="nome" name="nome" type="text" required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="João da Silva"
              />
            </div>

            <div>
              <label htmlFor="cpf_cnpj" className="block text-sm font-bold text-earth-800 mb-1">CPF / CNPJ (Opcional)</label>
              <input
                id="cpf_cnpj" name="cpf_cnpj" type="text"
                maxLength={14}
                pattern="\d*"
                title="Digite apenas números (11 para CPF ou 14 para CNPJ)"
                onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }}
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="Apenas números"
              />
            </div>

            <div>
              <label htmlFor="telefone" className="block text-sm font-bold text-earth-800 mb-1">Telefone *</label>
              <input
                id="telefone" name="telefone" type="tel" required
                maxLength={11}
                pattern="\d*"
                title="Digite o DDD e o número (10 ou 11 dígitos)"
                onInput={(e) => { e.currentTarget.value = e.currentTarget.value.replace(/\D/g, '') }}
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="Apenas números com DDD"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="email" className="block text-sm font-bold text-earth-800 mb-1">E-mail *</label>
              <input
                id="email" name="email" type="email" required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="joao@exemplo.com.br"
              />
            </div>

            <div className="relative">
              <label htmlFor="senha" className="block text-sm font-bold text-earth-800 mb-1">Senha *</label>
              <input
                id="senha" name="senha" type="password" required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="••••••••"
              />
              <Eye className="absolute right-4 top-10 w-5 h-5 text-earth-400 cursor-pointer" />
            </div>

            <div className="relative">
              <label htmlFor="confirmacao" className="block text-sm font-bold text-earth-800 mb-1">Confirmar Senha *</label>
              <input
                id="confirmacao" name="confirmacao" type="password" required
                className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-earth-50/50 transition-colors"
                placeholder="••••••••"
              />
              <Eye className="absolute right-4 top-10 w-5 h-5 text-earth-400 cursor-pointer" />
            </div>
          </div>

          <div className="flex items-start mt-6">
            <div className="flex items-center h-5">
              <input
                id="termos" name="termos" type="checkbox" required
                className="w-4 h-4 text-primary-600 border-earth-300 rounded focus:ring-primary-500"
              />
            </div>
            <div className="ml-3 text-sm">
              <label htmlFor="termos" className="font-medium text-earth-700">
                Eu concordo com os <Link href="/termos" target="_blank" className="text-primary-700 font-bold hover:underline">Termos de Uso</Link> e a <Link href="/privacidade" target="_blank" className="text-primary-700 font-bold hover:underline">Política de Privacidade</Link>.
              </label>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-all"
            >
              {loading ? "Cadastrando..." : "Cadastrar"} <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </form>

        <div className="mt-8 text-center">
          <p className="text-sm font-medium text-earth-600">
            Já possui uma conta?{" "}
            <Link href="/auth/login" className="font-bold text-primary-700 hover:text-primary-800 hover:underline transition-colors">
              Fazer login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
