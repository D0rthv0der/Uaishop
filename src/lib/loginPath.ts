import { safeNextPath } from "@/lib/safeNextPath";

/** Monta a URL de login preservando o destino interno. */
export function loginPath(next?: string | null) {
  const path = safeNextPath(next);
  if (!path) return "/auth/login";
  return `/auth/login?next=${encodeURIComponent(path)}`;
}

/** Rotas que redirecionam para login quando não há sessão. */
export function isSessionGatedPath(pathname: string) {
  if (
    pathname === "/apoio-decisao" ||
    pathname.startsWith("/apoio-decisao/") ||
    pathname === "/comparar" ||
    pathname.startsWith("/comparar/") ||
    pathname === "/favoritos" ||
    pathname.startsWith("/favoritos/") ||
    pathname === "/perfil" ||
    pathname.startsWith("/perfil/") ||
    pathname === "/anuncios" ||
    pathname === "/anuncios/novo" ||
    pathname.startsWith("/anuncios/novo/")
  ) {
    return true;
  }
  return /^\/anuncios\/[^/]+\/editar\/?$/.test(pathname);
}

/** Evita prefetch de redirect para login: deslogado vai direto à tela de entrar. */
export function sessionAwareHref(pathname: string, loggedIn: boolean) {
  if (!loggedIn && isSessionGatedPath(pathname)) return loginPath(pathname);
  return pathname;
}

export function isAuthRequiredMessage(message?: string | null) {
  if (!message) return false;
  return (
    message.includes("Entre na sua conta") ||
    message.includes("autenticado") ||
    message === "Acesso negado."
  );
}
