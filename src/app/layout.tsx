import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { Suspense } from "react";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UaiShop — Tratores agrícolas",
  description:
    "Plataforma de intermediação de anúncios de tratores agrícolas para pequenos e médios produtores rurais.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { getSession } = await import("@/lib/auth");
  const session = await getSession();

  if (session) {
    const { prisma } = await import("@/lib/prisma");
    const dbUser = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { foto_perfil: true, nome: true },
    });
    if (dbUser) {
      session.foto_perfil = dbUser.foto_perfil;
      session.nome = dbUser.nome;
    }
  }

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex font-sans bg-earth-50 text-earth-900">
        <Suspense
          fallback={
            <aside className="w-64 bg-white border-r border-earth-200" />
          }
        >
          <Sidebar session={session} />
        </Suspense>
        <div className="flex-grow flex flex-col min-h-screen overflow-x-hidden">
          <main className="flex-grow flex flex-col">{children}</main>
        </div>
      </body>
    </html>
  );
}
