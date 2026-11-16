"use client";

/** Erro devolvido pelas actions admin quando a sessão não passa em requireDbAdmin. */
export const ADMIN_ACCESS_DENIED = "Acesso negado.";

export function isAdminAccessDenied(error: string | null | undefined) {
  return error === ADMIN_ACCESS_DENIED;
}

export function adminLoginPath() {
  return "/auth/login?aviso=sessao";
}
