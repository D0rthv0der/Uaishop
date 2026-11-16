import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import "./globals.css";
import { AppChrome } from "@/components/AppChrome";
import { A11yProvider } from "@/components/A11yMenu";
import { getSession } from "@/lib/auth";
import { ADMIN_HOME, isAdminPage } from "@/lib/adminGate";
import { displayPersonName } from "@/lib/validations";
import type { SiteSession } from "@/components/SiteHeader";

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
  const pathname = (await headers()).get("x-pathname") || "";
  if (session?.isAdmin && pathname && !isAdminPage(pathname)) {
    redirect(ADMIN_HOME);
  }
  const chromeSession: SiteSession = session
    ? {
        userId: session.userId,
        email: session.email,
        nome: displayPersonName({
          nome: typeof session.nome === "string" ? session.nome : "",
          sobrenome:
            typeof session.sobrenome === "string" ? session.sobrenome : "",
        }) || session.nome || "",
        isAdmin: session.isAdmin,
        foto_perfil:
          typeof session.foto_perfil === "string" ? session.foto_perfil : null,
      }
    : null;

  return (
    <html
      lang="pt-BR"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col bg-earth-50 font-sans text-earth-900">
        <Script src="/a11y-boot.js" strategy="beforeInteractive" />
        <a
          href="#conteudo"
          className="sr-only focus:not-sr-only focus:absolute focus:z-[200] focus:top-3 focus:left-3 focus:px-4 focus:py-3 focus:bg-primary-800 focus:text-white focus:rounded-lg focus:font-bold focus:shadow-lg"
        >
          Ir para o conteúdo
        </a>
        <A11yProvider>
          <AppChrome session={chromeSession}>{children}</AppChrome>
        </A11yProvider>
      </body>
    </html>
  );
}
