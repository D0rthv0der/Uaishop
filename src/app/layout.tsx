import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
  "Plataforma de intermediação de anúncios de tratores agrícolas para pequenos e médios produtores rurais.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "UaiShop — Tratores agrícolas",
  description: siteDescription,
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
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
  let unreadNotifications = 0;

  if (session) {
    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { foto_perfil: true, nome: true },
    });
    if (dbUser) {
      session.foto_perfil = dbUser.foto_perfil;
      session.nome = dbUser.nome;
    }
    if (!session.isAdmin) {
      unreadNotifications = await prisma.notification.count({
        where: { user_id: session.userId, lida: false },
      });
    }
  }

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex font-sans bg-earth-50 text-earth-900">
        <Sidebar session={session} unreadNotifications={unreadNotifications} />
        <div className="flex-grow flex flex-col min-h-screen overflow-x-hidden">
          <main className="flex-grow flex flex-col">{children}</main>
        </div>
      </body>
    </html>
  );
}
