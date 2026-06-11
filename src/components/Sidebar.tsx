"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/actions/auth";
import { 
  Tractor, 
  Filter, 
  ArrowLeftRight, 
  Lightbulb, 
  Megaphone, 
  Heart, 
  Settings, 
  LogOut 
} from "lucide-react";

export function Sidebar({ session }: { session: any }) {
  const pathname = usePathname();

  if (pathname.startsWith("/auth")) return null;

  let navItems = [];

  if (session?.isAdmin) {
    navItems = [
      { name: "Admin (Marcas)", href: "/admin/marcas", icon: <Settings className="w-5 h-5" /> },
      { name: "Admin (Modelos)", href: "/admin/modelos", icon: <Settings className="w-5 h-5" /> }
    ];
  } else {
    navItems = [
      { name: "Tratores", href: "/", icon: <Tractor className="w-5 h-5" /> },
      { name: "Filtros", href: "/?filters=open", icon: <Filter className="w-5 h-5" /> },
      { name: "Comparação", href: "/comparar", icon: <ArrowLeftRight className="w-5 h-5" /> },
      { name: "Recomendações", href: "/apoio-decisao", icon: <Lightbulb className="w-5 h-5" /> },
    ];

    if (session) {
      navItems.push({ name: "Meus Anúncios", href: "/anuncios", icon: <Megaphone className="w-5 h-5" /> });
      navItems.push({ name: "Favoritos", href: "/favoritos", icon: <Heart className="w-5 h-5" /> });
    }
  }

  const logoHref = session?.isAdmin ? "/admin/marcas" : "/";

  return (
    <aside className="w-64 bg-white border-r border-earth-200 flex flex-col h-screen sticky top-0">
      <div className="p-6 border-b border-earth-100 flex-shrink-0">
        <Link href={logoHref} className="flex items-center gap-2">
          {/* Logo SVG baseada na imagem fornecida */}
          <svg width="36" height="36" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="flex-shrink-0">
            {/* Alça da sacola */}
            <path d="M 35 40 C 35 15, 65 15, 65 40" stroke="#d6d3d1" strokeWidth="8" fill="none" />
            {/* Folha Esquerda */}
            <path d="M 50 45 Q 25 45, 20 25 Q 45 20, 50 45" fill="#4ade80" />
            {/* Folha Direita */}
            <path d="M 50 45 Q 75 45, 80 25 Q 55 20, 50 45" fill="#4ade80" />
            {/* Corpo em U */}
            <path d="M 25 45 L 25 65 C 25 90, 75 90, 75 65 L 75 45" stroke="#84cc16" strokeWidth="16" strokeLinecap="round" fill="none" />
          </svg>
          <span className="text-3xl font-black tracking-tight text-primary-600" style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}>
            UaiShop
          </span>
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto py-6 flex flex-col gap-2 px-4">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                isActive
                  ? "bg-primary-50 text-primary-800 border-r-4 border-primary-700"
                  : "text-earth-600 hover:bg-earth-50 hover:text-earth-900"
              }`}
            >
              {item.icon}
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-earth-200">
        {session ? (
          <div className="flex flex-col gap-2">
            <Link
              href="/perfil"
              className="flex items-center gap-3 px-4 py-2 rounded-lg font-medium text-earth-700 hover:bg-earth-100 transition-colors"
            >
              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center text-primary-800 font-bold border border-primary-200 overflow-hidden">
                {session.foto_perfil ? (
                  <img src={session.foto_perfil} alt={session.nome} className="w-full h-full object-cover" />
                ) : (
                  session.nome.charAt(0).toUpperCase()
                )}
              </div>
              <span className="truncate flex-1 text-sm">{session.nome}</span>
            </Link>
            <form action={logoutAction} className="w-full">
              <button
                type="submit"
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg font-medium text-earth-600 hover:bg-red-50 hover:text-red-600 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                Sair
              </button>
            </form>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <Link
              href="/auth/login"
              className="w-full text-center block px-4 py-2 rounded-lg font-bold text-primary-800 bg-primary-50 hover:bg-primary-100 transition-colors"
            >
              Entrar
            </Link>
            <Link
              href="/auth/register"
              className="w-full text-center block px-4 py-2 rounded-lg font-bold text-white bg-primary-700 hover:bg-primary-800 transition-colors shadow-sm"
            >
              Criar Conta
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}
