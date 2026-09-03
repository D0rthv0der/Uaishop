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
  return { nome: parts[0], sobrenome: parts.slice(1).join(" ") };
}

export function joinPersonName(firstRaw: string, lastRaw: string) {
  const first = (firstRaw || "").trim();
  const last = (lastRaw || "").trim();
  if (!first || !last) return "";
  return capitalizeName(`${first} ${last}`.replace(/\s+/g, " "));
}

export function isValidPhone(phone: string) {
  const digits = phone.replace(/[^\d]+/g, '');
  return digits.length === 10 || digits.length === 11;
}

export function isValidEmail(email: string) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}
