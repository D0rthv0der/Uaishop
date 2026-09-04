import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { displayPersonName } from "@/lib/validations";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "https://uaishop.net.br";
const siteDescription =
  "Compre e venda tratores. Feito para o produtor rural."

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#15803d",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "UaiShop — Tratores agrícolas",
  description: siteDescription,
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/images/uaishop-logo.png", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
  openGraph: {
    title: "UaiShop — Tratores agrícolas",
    description: siteDescription,
    url: siteUrl,
    siteName: "UaiShop",
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "UaiShop — Tratores agrícolas",
    description: siteDescription,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();
  let sidebarSession = session;

  if (session) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { foto_perfil: true, nome: true, sobrenome: true },
    });
    sidebarSession = {
      userId: session.userId,
      email: session.email,
      nome: dbUser ? displayPersonName(dbUser) : session.nome,
      isAdmin: session.isAdmin,
      foto_perfil: dbUser?.foto_perfil ?? null,
    };
  }

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col md:flex-row font-sans bg-earth-50 text-earth-900">
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[200] focus:top-3 focus:left-3 focus:px-4 focus:py-3 focus:bg-primary-800 focus:text-white focus:rounded-lg focus:font-bold focus:shadow-lg"
        >
          Ir para o conteúdo
        </a>
        <Sidebar session={sidebarSession} />
        <div className="flex-grow flex flex-col min-h-0 md:min-h-screen min-w-0 overflow-x-hidden">
          <main id="conteudo" className="flex-grow flex flex-col" tabIndex={-1}>
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
