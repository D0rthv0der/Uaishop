"use client";

import { Suspense, useState, useSyncExternalStore } from "react";
import { registerAction } from "@/app/actions/auth";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Camera, Pencil, ArrowRight } from "lucide-react";
import { LegalModal } from "@/components/LegalModal";
import { PasswordField } from "@/components/PasswordField";
import { PhoneField } from "@/components/PhoneField";
import { AuthShowcase } from "@/components/AuthShowcase";
import { MIN_PASSWORD_LENGTH, passwordError, phoneDigits, splitPersonName } from "@/lib/validations";
import { MAX_PROFILE_PHOTO_BYTES, imageTooLargeMessage } from "@/lib/imageFile";
import { safeNextPath } from "@/lib/safeNextPath";

function RegisterNextField() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  if (!next) return null;
  return <input type="hidden" name="next" value={next} />;
}

function LoginLink() {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const href = next
    ? `/auth/login?next=${encodeURIComponent(next)}`
    : "/auth/login";
  return (
    <Link
      href={href}
      className="font-bold text-primary-700 underline decoration-primary-300 underline-offset-4 hover:text-primary-600"
    >
      Entrar
    </Link>
  );
}

const DRAFT_KEY = "uaishop-register-draft";
const EMPTY_DRAFT = {
  nome: "",
  sobrenome: "",
  cpf_cnpj: "",
  telefone: "",
  email: "",
};

type RegisterDraft = typeof EMPTY_DRAFT;

let draftSnapshot: RegisterDraft = EMPTY_DRAFT;
let draftRaw: string | null | undefined;
const draftListeners = new Set<() => void>();

function parseDraft(raw: string | null): RegisterDraft {
  if (!raw) return EMPTY_DRAFT;
  try {
    const parsed = JSON.parse(raw) as Partial<RegisterDraft>;
    const split =
      parsed.nome && !parsed.sobrenome
        ? splitPersonName(parsed.nome)
        : { nome: parsed.nome || "", sobrenome: parsed.sobrenome || "" };
    return {
      nome: split.nome,
      sobrenome: split.sobrenome,
      cpf_cnpj: parsed.cpf_cnpj || "",
      telefone: phoneDigits(parsed.telefone || ""),
      email: parsed.email || "",
    };
  } catch {
    return EMPTY_DRAFT;
  }
}

function readDraftSnapshot() {
  const raw = sessionStorage.getItem(DRAFT_KEY);
  if (raw === draftRaw) return draftSnapshot;
  draftRaw = raw;
  draftSnapshot = parseDraft(raw);
  return draftSnapshot;
}

function subscribeDraft(onStoreChange: () => void) {
  draftListeners.add(onStoreChange);
  return () => draftListeners.delete(onStoreChange);
}

function publishDraft(next: RegisterDraft) {
  const raw = JSON.stringify(next);
  sessionStorage.setItem(DRAFT_KEY, raw);
  draftRaw = raw;
  draftSnapshot = next;
  draftListeners.forEach((listener) => listener());
}

function clearStoredDraft() {
  sessionStorage.removeItem(DRAFT_KEY);
  draftRaw = null;
  draftSnapshot = EMPTY_DRAFT;
  draftListeners.forEach((listener) => listener());
}

export default function RegisterPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<"termos" | "privacidade" | null>(null);
  const draft = useSyncExternalStore(subscribeDraft, readDraftSnapshot, () => EMPTY_DRAFT);

  function updateDraft(field: keyof RegisterDraft, value: string) {
    publishDraft({ ...draft, [field]: value });
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > MAX_PROFILE_PHOTO_BYTES) {
        setError(imageTooLargeMessage(MAX_PROFILE_PHOTO_BYTES));
        e.target.value = "";
        setPreview(null);
        return;
      }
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

    const senhaInvalida = passwordError(senha);
    if (senhaInvalida) {
      setError(senhaInvalida);
      setLoading(false);
      return;
    }

    try {
      const result = await registerAction(formData);
      if (result && "error" in result && result.error) {
        setError(result.error);
        setLoading(false);
        return;
      }
      if (result && "ok" in result && result.ok) {
        clearStoredDraft();
        window.location.assign(result.next);
        return;
      }
      setError("Não foi possível criar a conta agora. Tente de novo.");
      setLoading(false);
    } catch {
      setError("Não foi possível criar a conta agora. Tente de novo.");
      setLoading(false);
    }
  }

  const fieldClass =
    "block w-full appearance-none rounded-lg border border-earth-300 bg-white px-3 py-2.5 text-earth-900 shadow-sm placeholder-earth-400 focus:border-primary-500 focus:ring-2 focus:ring-primary-500 focus:outline-none sm:text-sm";

  return (
    <div className="flex min-h-screen bg-white">
      <AuthShowcase />

      <div className="flex min-h-screen flex-1 flex-col justify-center bg-white px-4 py-6 sm:px-6 lg:h-screen lg:overflow-hidden lg:px-10 lg:py-5 xl:px-16">
        <div className="mx-auto w-full max-w-xl">
          <form id="cadastro-form" className="space-y-3" onSubmit={handleSubmit}>
            <div className="mb-1 flex items-center gap-4">
              <label
                htmlFor="foto_perfil"
                className="group relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-earth-300 bg-earth-200 text-earth-500 hover:bg-earth-300"
              >
                {preview ? (
                  <img src={preview} alt="Pré-visualização" className="h-full w-full object-cover" />
                ) : (
                  <Camera className="h-6 w-6" />
                )}
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                  <Pencil className="h-4 w-4 text-white" />
                </span>
              </label>
              <input
                type="file"
                id="foto_perfil"
                name="foto_perfil"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleFileChange}
              />
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-earth-900 lg:text-3xl">
                  Criar conta
                </h2>
                <p className="text-sm text-earth-600 sm:text-base">
                  Já tem conta?{" "}
                  <Suspense fallback={<span className="font-bold text-primary-700">Entrar</span>}>
                    <LoginLink />
                  </Suspense>
                </p>
              </div>
            </div>

            <Suspense>
              <RegisterNextField />
            </Suspense>

            {error && (
              <div className="rounded-md border-l-4 border-red-500 bg-red-50 p-3 text-sm font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="nome" className="mb-1 block text-sm font-bold text-earth-800">
                  Nome *
                </label>
                <input
                  id="nome"
                  name="nome"
                  type="text"
                  required
                  value={draft.nome}
                  onChange={(e) => updateDraft("nome", e.target.value)}
                  className={fieldClass}
                  placeholder="João"
                />
              </div>
              <div>
                <label htmlFor="sobrenome" className="mb-1 block text-sm font-bold text-earth-800">
                  Sobrenome *
                </label>
                <input
                  id="sobrenome"
                  name="sobrenome"
                  type="text"
                  required
                  value={draft.sobrenome}
                  onChange={(e) => updateDraft("sobrenome", e.target.value)}
                  className={fieldClass}
                  placeholder="da Silva"
                />
              </div>

              <PhoneField
                required
                value={draft.telefone}
                onDigitsChange={(digits) => updateDraft("telefone", digits)}
                className={fieldClass}
              />

              <div>
                <label htmlFor="cpf_cnpj" className="mb-1 block text-sm font-bold text-earth-800">
                  CPF/CNPJ
                </label>
                <input
                  id="cpf_cnpj"
                  name="cpf_cnpj"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  pattern="\d*"
                  value={draft.cpf_cnpj}
                  title="Opcional. CPF com 11 números ou CNPJ com 14, sem pontos ou traços."
                  onInput={(e) => {
                    const v = e.currentTarget.value.replace(/\D/g, "");
                    e.currentTarget.value = v;
                    updateDraft("cpf_cnpj", v);
                  }}
                  className={fieldClass}
                  placeholder="CPF ou CNPJ, só números"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="email" className="mb-1 block text-sm font-bold text-earth-800">
                  E-mail *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  value={draft.email}
                  onChange={(e) => updateDraft("email", e.target.value)}
                  pattern="[a-z0-9._%+\-]+@[a-z0-9.-]+\.[a-z]{2,}$"
                  title="Digite um e-mail válido (ex: joao@exemplo.com)"
                  className={fieldClass}
                  placeholder="joao@exemplo.com.br"
                />
              </div>

              <PasswordField
                id="senha"
                name="senha"
                label="Senha *"
                required
                minLength={MIN_PASSWORD_LENGTH}
                title={`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
                placeholder={`Mínimo ${MIN_PASSWORD_LENGTH} caracteres`}
                className={`${fieldClass} pr-12`}
              />

              <PasswordField
                id="confirmacao"
                name="confirmacao"
                label="Confirmar senha *"
                required
                minLength={MIN_PASSWORD_LENGTH}
                title={`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`}
                placeholder="••••••••"
                className={`${fieldClass} pr-12`}
              />
            </div>

            <div className="flex items-start gap-2.5 pt-1">
              <input
                id="termos"
                name="termos"
                type="checkbox"
                required
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-earth-300 text-primary-600 focus:ring-primary-500"
              />
              <div className="text-xs leading-snug font-medium text-earth-700 sm:text-sm">
                <label htmlFor="termos" className="cursor-pointer">
                  Li e aceito os{" "}
                </label>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setLegalDoc("termos");
                  }}
                  className="font-bold text-primary-700 hover:underline"
                >
                  Termos de uso
                </button>{" "}
                e a{" "}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setLegalDoc("privacidade");
                  }}
                  className="font-bold text-primary-700 hover:underline"
                >
                  Política de privacidade
                </button>
                . Entendo que a UaiShop conecta pessoas e que a negociação é feita direto entre quem anuncia e quem compra.
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="group relative flex w-full items-center justify-center gap-2 rounded-xl bg-primary-800 px-4 py-3 text-base font-bold text-white hover:bg-primary-900 disabled:opacity-70"
            >
              {loading ? "Cadastrando..." : "Criar conta"}{" "}
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>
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
