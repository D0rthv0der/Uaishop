import { isValidCpfCnpj } from "@/lib/validations";

export function splitDocumento(raw: string | null | undefined): {
  cpf: string | null;
  cnpj: string | null;
  error?: string;
} {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) {
    return { cpf: null, cnpj: null };
  }
  if (!isValidCpfCnpj(digits)) {
    return { cpf: null, cnpj: null, error: "CPF ou CNPJ inválido." };
  }
  if (digits.length === 11) {
    return { cpf: digits, cnpj: null };
  }
  return { cpf: null, cnpj: digits };
}

export function documentoAtual(user: { cpf?: string | null; cnpj?: string | null }) {
  return user.cpf || user.cnpj || "";
}
