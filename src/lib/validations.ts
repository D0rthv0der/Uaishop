export function isValidCpfCnpj(val: string) {
  const digits = val.replace(/[^\d]+/g, '');
  
  if (digits.length === 11) {
    // Validação CPF
    if (!!digits.match(/(\d)\1{10}/)) return false;
    const calc = (n: number) => {
      let sum = 0;
      for (let i = 1; i <= n; i++) sum += parseInt(digits.substring(i - 1, i)) * (n + 2 - i);
      let rem = (sum * 10) % 11;
      if (rem === 10 || rem === 11) rem = 0;
      return rem === parseInt(digits.substring(n, n + 1));
    };
    return calc(9) && calc(10);
  } else if (digits.length === 14) {
    // Validação CNPJ
    if (!!digits.match(/(\d)\1{13}/)) return false;
    const calc = (length: number) => {
      let sum = 0;
      let pos = length - 7;
      for (let i = length; i >= 1; i--) {
        sum += parseInt(digits.charAt(length - i)) * pos--;
        if (pos < 2) pos = 9;
      }
      return sum % 11 < 2 ? 0 : 11 - (sum % 11);
    };
    return calc(12) === parseInt(digits.charAt(12)) && calc(13) === parseInt(digits.charAt(13));
  }
  
  return false;
}

export function capitalizeName(name: string) {
  if (!name) return name;
  return name
    .toLowerCase()
    .split(" ")
    .map(word => {
      if (["da", "de", "do", "das", "dos", "e"].includes(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

export function splitPersonName(full: string): { nome: string; sobrenome: string } {
  const parts = (full || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { nome: "", sobrenome: "" };
  if (parts.length === 1) return { nome: parts[0], sobrenome: "" };
  return {
    nome: parts.slice(0, -1).join(" "),
    sobrenome: parts[parts.length - 1],
  };
}

export function joinPersonName(firstRaw: string, lastRaw: string) {
  const first = capitalizeName((firstRaw || "").trim());
  const last = capitalizeName((lastRaw || "").trim());
  if (!first || !last) return "";
  return `${first} ${last}`.replace(/\s+/g, " ");
}

export function displayPersonName(user: {
  nome?: string | null;
  sobrenome?: string | null;
}) {
  const first = capitalizeName((user.nome || "").trim());
  const last = capitalizeName((user.sobrenome || "").trim());
  return [first, last].filter(Boolean).join(" ");
}

export function personNameFields(user: {
  nome?: string | null;
  sobrenome?: string | null;
}) {
  if ((user.sobrenome || "").trim()) {
    return {
      nome: (user.nome || "").trim(),
      sobrenome: (user.sobrenome || "").trim(),
    };
  }
  return splitPersonName(user.nome || "");
}

export function phoneDigits(phone: string) {
  return (phone || "").replace(/\D/g, "").slice(0, 11);
}

/** DDD 55 é o Rio Grande do Sul. Só trata como código do país quando o número já é mais longo que um telefone nacional. */
export function whatsAppDigits(phone: string) {
  const digits = (phone || "").replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) return digits;
  return `55${digits}`;
}

export function formatPhoneBR(phone: string) {
  const d = phoneDigits(phone);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function isValidPhone(phone: string) {
  const digits = phoneDigits(phone);
  return digits.length === 10 || digits.length === 11;
}

export function isValidEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

export const MIN_PASSWORD_LENGTH = 8;

const OBVIOUS_PASSWORDS = new Set([
  "123456",
  "1234567",
  "12345678",
  "123456789",
  "000000",
  "111111",
  "123123",
  "654321",
  "password",
  "admin123",
  "usuario123",
  "qwerty",
  "abc123",
]);

export function passwordError(senha: string) {
  const value = senha || "";
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) {
    return "A senha precisa de letras e números.";
  }
  if (OBVIOUS_PASSWORDS.has(value.toLowerCase())) {
    return "Escolha uma senha menos óbvia.";
  }
  return null;
}

export function isValidPassword(senha: string) {
  return passwordError(senha) === null;
}
