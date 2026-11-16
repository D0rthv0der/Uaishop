import Link from "next/link";
import { A11yOpenLink } from "@/components/A11yMenu";
import { sessionAwareHref } from "@/lib/loginPath";

export function SiteFooter({
  admin = false,
  loggedIn = false,
}: {
  admin?: boolean;
  loggedIn?: boolean;
}) {
  const anunciarHref = sessionAwareHref("/anuncios/novo", loggedIn);
  return (
    <footer className="mt-auto bg-primary-900">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-sm text-white/80">
          © {new Date().getFullYear()} UaiShop — intermediação de tratores
        </p>
        <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-white">
          {admin ? (
            <>
              <Link href="/admin/marcas" className="hover:text-white/80">
                Marcas
              </Link>
              <Link href="/admin/modelos" className="hover:text-white/80">
                Modelos
              </Link>
            </>
          ) : (
            <>
              <Link href="/tratores" className="hover:text-white/80">
                Tratores
              </Link>
              <Link href={anunciarHref} prefetch={loggedIn} className="hover:text-white/80">
                Anunciar
              </Link>
            </>
          )}
          {!admin && (
            <>
              <Link href="/termos" className="hover:text-white/80">
                Termos
              </Link>
              <Link href="/privacidade" className="hover:text-white/80">
                Privacidade
              </Link>
            </>
          )}
          <A11yOpenLink className="hover:text-white/80" />
        </nav>
      </div>
    </footer>
  );
}
