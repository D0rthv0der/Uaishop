"use client";

import { useEffect, useState } from "react";
import { resendResetCode, verifyResetCode } from "@/app/actions/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft } from "lucide-react";
import { ResetShell } from "@/components/ResetShell";

export function CodeForm({
  email,
  initialCooldown,
  origem,
}: {
  email: string;
  initialCooldown: number;
  origem?: "perfil";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [codigo, setCodigo] = useState("");
  const [cooldown, setCooldown] = useState(initialCooldown);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await verifyResetCode(new FormData(e.currentTarget));
      if (result?.error) {
        setError(result.error);
        return;
      }
      router.push("/auth/esqueci-senha/nova-senha");
      router.refresh();
    } catch {
      setError("Não foi possível verificar o código.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ResetShell subtitle="Trocar senha">
      <form className="space-y-6" onSubmit={handleSubmit}>
        <div>
          <h2 className="text-xl font-bold text-earth-900 mb-1">Verifique seu e-mail</h2>
          <p className="text-earth-500 text-sm">
            {origem === "perfil" ? (
              <>
                Enviamos um código de 6 dígitos para <strong>{email}</strong>. Ele expira em <strong>15 minutos</strong>.
              </>
            ) : (
              <>
                Se <strong>{email}</strong> estiver cadastrado, enviamos um código de 6 dígitos. Ele expira em <strong>15 minutos</strong>.
              </>
            )}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 text-red-700 p-4 rounded-lg text-sm text-center font-bold border border-red-200">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="codigo" className="block text-sm font-bold text-earth-700 mb-1.5">Código do e-mail *</label>
          <input
            id="codigo"
            name="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="w-full px-4 py-3 border border-earth-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none bg-earth-50/50 text-center text-2xl tracking-[0.4em] font-bold"
          />
        </div>

        <button
          type="submit"
          disabled={loading || codigo.length !== 6}
          className="w-full flex justify-center items-center gap-2 py-3.5 px-4 rounded-lg text-white bg-primary-800 hover:bg-primary-900 font-bold text-lg disabled:opacity-70"
        >
          {loading ? "Verificando..." : "Verificar código"} <ArrowRight className="w-5 h-5" />
        </button>

        <button
          type="button"
          disabled={loading || cooldown > 0}
          onClick={async () => {
            setLoading(true);
            setError("");
            try {
              const result = await resendResetCode();
              if (result?.error) {
                setError(result.error);
                if ("retryAfter" in result && typeof result.retryAfter === "number") {
                  setCooldown(result.retryAfter);
                }
              } else {
                setCooldown(60);
              }
            } catch {
              setError("Não foi possível reenviar o código.");
            } finally {
              setLoading(false);
            }
          }}
          className="w-full text-sm font-bold text-primary-700 hover:text-primary-900 disabled:text-earth-400 disabled:cursor-not-allowed"
        >
          {cooldown > 0 ? `Reenviar código em ${cooldown}s` : "Reenviar código"}
        </button>
      </form>
      <div className="mt-8 text-center">
        <Link
          href={origem === "perfil" ? "/perfil" : "/auth/esqueci-senha"}
          className="inline-flex items-center gap-2 text-sm font-bold text-earth-600 hover:text-earth-900"
        >
          <ArrowLeft className="w-4 h-4" />
          {origem === "perfil" ? "Voltar ao perfil" : "Usar outro e-mail"}
        </Link>
      </div>
    </ResetShell>
  );
}
