"use client";

import { useEffect, useState } from "react";
import { registerAction } from "@/app/actions/auth";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Camera, Pencil, ArrowRight } from "lucide-react";
import { LegalModal } from "@/components/LegalModal";
import { PasswordField } from "@/components/PasswordField";
import { splitPersonName } from "@/lib/validations";

const DRAFT_KEY = "uaishop-register-draft";

export default function RegisterPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<"termos" | "privacidade" | null>(null);
  const [draft, setDraft] = useState({
    nome: "",
    sobrenome: "",
    cpf_cnpj: "",
    telefone: "",
    email: "",
  });

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<typeof draft> & { nome?: string };
        const split =
          parsed.nome && !parsed.sobrenome
            ? splitPersonName(parsed.nome)
            : { nome: parsed.nome || "", sobrenome: parsed.sobrenome || "" };
        setDraft({
          nome: split.nome,
          sobrenome: split.sobrenome,
          cpf_cnpj: parsed.cpf_cnpj || "",
          telefone: parsed.telefone || "",
          email: parsed.email || "",
        });
      }
    } catch {
      /* ignore */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateDraft(field: keyof typeof draft, value: string) {
    setDraft((prev) => {
      const next = { ...prev, [field]: value };
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
      return next;
    });
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setPreview(url);
    } else {
      setPreview(null);
    }
  };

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
      sessionStorage.removeItem(DRAFT_KEY);
      router.push("/");
      router.refresh();
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Lado Esquerdo - Imagem Premium (Fixa) */}
      <div className="hidden lg:flex lg:w-1/2 bg-earth-900 overflow-hidden fixed h-screen top-0 left-0">
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/40 z-10" />
        <img 
          src="/images/auth-bg.png" 
          alt="Trator em uma fazenda ao pôr do sol" 
          className="absolute inset-0 w-full h-full object-cover transform hover:scale-105 transition-transform duration-10000"
        />
        <div className="relative z-20 flex flex-col justify-between h-full p-12 text-white w-full">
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
              Faça Parte da Comunidade
            </div>
            <p className="text-xl text-white/90 max-w-lg font-medium drop-shadow">
              Crie sua conta agora e tenha acesso imediato às melhores ofertas de máquinas do Brasil.
            </p>
          </div>
        </div>
      </div>

      {/* Lado Direito - Formulário (Rola a página) */}
      <div className="flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-20 xl:px-24 bg-earth-50 lg:ml-[50%] min-h-screen">
        <div className="mx-auto w-full max-w-xl">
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

            <h2 className="text-4xl font-extrabold text-earth-900 tracking-tight mb-2">Crie sua conta</h2>
            <p className="text-earth-600 text-lg">
              Já possui uma conta?{" "}
              <Link href="/auth/login" className="font-bold text-primary-700 hover:text-primary-600 transition-colors underline decoration-primary-300 underline-offset-4">
                Fazer login
              </Link>
            </p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-md text-sm font-medium animate-in fade-in slide-in-from-top-2">
                {error}
              </div>
            )}

            {/* Profile Photo Placeholder */}
            <div className="flex flex-col items-center lg:items-start justify-center mb-8">
              <label htmlFor="foto_perfil" className="w-24 h-24 bg-earth-200 rounded-full flex items-center justify-center text-earth-500 border border-earth-300 relative cursor-pointer hover:bg-earth-300 transition-colors shadow-inner group">
                {preview ? (
                  <img src={preview} alt="Pré-visualização" className="w-full h-full object-cover rounded-full" />
                ) : (
                  <Camera className="w-8 h-8" />
                )}
                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                  <Pencil className="w-5 h-5 text-white" />
                </div>
                {!preview && (
                  <div className="absolute bottom-0 right-0 bg-primary-700 text-white p-2 rounded-full shadow-md translate-x-1 translate-y-1">
                    <Pencil className="w-3 h-3" />
                  </div>
                )}
              </label>
              <input 
                type="file" 
                id="foto_perfil" 
                name="foto_perfil" 
                accept="image/*" 
                className="hidden" 
                onChange={handleFileChange}
              />
              <span className="text-sm font-bold text-earth-600 mt-3">Adicionar Foto (Opcional)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="nome" className="block text-sm font-bold text-earth-800 mb-1.5">Nome *</label>
                <input
                  id="nome" name="nome" type="text" required
                  value={draft.nome}
                  onChange={(e) => updateDraft("nome", e.target.value)}
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="João"
                />
              </div>
              <div>
                <label htmlFor="sobrenome" className="block text-sm font-bold text-earth-800 mb-1.5">Sobrenome *</label>
                <input
                  id="sobrenome" name="sobrenome" type="text" required
                  value={draft.sobrenome}
                  onChange={(e) => updateDraft("sobrenome", e.target.value)}
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="da Silva"
                />
              </div>

              <div>
                <label htmlFor="cpf_cnpj" className="block text-sm font-bold text-earth-800 mb-1.5">CPF / CNPJ</label>
                <input
                  id="cpf_cnpj" name="cpf_cnpj" type="text"
                  maxLength={14}
                  pattern="\d*"
                  value={draft.cpf_cnpj}
                  title="Digite apenas números (11 para CPF ou 14 para CNPJ)"
                  onInput={(e) => {
                    const v = e.currentTarget.value.replace(/\D/g, "");
                    e.currentTarget.value = v;
                    updateDraft("cpf_cnpj", v);
                  }}
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="Apenas números"
                />
              </div>

              <div>
                <label htmlFor="telefone" className="block text-sm font-bold text-earth-800 mb-1.5">Telefone *</label>
                <input
                  id="telefone" name="telefone" type="tel" required
                  maxLength={11}
                  pattern="\d*"
                  value={draft.telefone}
                  title="Digite o DDD e o número (10 ou 11 dígitos)"
                  onInput={(e) => {
                    const v = e.currentTarget.value.replace(/\D/g, "");
                    e.currentTarget.value = v;
                    updateDraft("telefone", v);
                  }}
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="DDD + Número"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="email" className="block text-sm font-bold text-earth-800 mb-1.5">E-mail *</label>
                <input
                  id="email" name="email" type="email" required
                  value={draft.email}
                  onChange={(e) => updateDraft("email", e.target.value)}
                  pattern="[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                  title="Digite um e-mail válido (ex: joao@exemplo.com)"
                  className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm"
                  placeholder="joao@exemplo.com.br"
                />
              </div>

              <PasswordField
                id="senha"
                name="senha"
                label="Senha *"
                required
                placeholder="••••••••"
                className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm pr-12"
              />

              <PasswordField
                id="confirmacao"
                name="confirmacao"
                label="Confirmar Senha *"
                required
                placeholder="••••••••"
                className="appearance-none block w-full px-4 py-3.5 border border-earth-300 placeholder-earth-400 text-earth-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 sm:text-sm bg-white transition-all shadow-sm pr-12"
              />
            </div>

            <div className="flex items-start mt-6 bg-white p-4 rounded-xl border border-earth-200 shadow-sm">
              <div className="flex items-center h-5 mt-0.5">
                <input
                  id="termos" name="termos" type="checkbox" required
                  className="w-5 h-5 text-primary-600 border-earth-300 rounded focus:ring-primary-500"
                />
              </div>
              <div className="ml-3 text-sm font-medium text-earth-700 leading-relaxed">
                <label htmlFor="termos" className="cursor-pointer">
                  Eu li e concordo com os{" "}
                </label>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setLegalDoc("termos");
                  }}
                  className="text-primary-700 font-bold hover:underline"
                >
                  Termos de Uso
                </button>{" "}
                e a{" "}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setLegalDoc("privacidade");
                  }}
                  className="text-primary-700 font-bold hover:underline"
                >
                  Política de Privacidade
                </button>{" "}
                do UaiShop.
              </div>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="group relative w-full flex justify-center items-center gap-2 py-4 px-4 border border-transparent rounded-xl text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-70 transition-all active:scale-[0.98]"
              >
                {loading ? "Cadastrando..." : "Cadastrar Agora"} <ArrowRight className="w-6 h-6 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </form>
        </div>
      </div>
      <LegalModal
        open={legalDoc !== null}
        doc={legalDoc}
        onClose={() => setLegalDoc(null)}
      />
    </div>
  );
}
