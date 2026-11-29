import { getSession, readSessionCookie } from "@/lib/auth";
import { recordSecurityEvent } from "@/lib/securityEvent";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (session?.isAdmin) {
    return children;
  }

  const raw = await readSessionCookie();
  if (raw?.userId) {
    await recordSecurityEvent({
      tipo: "acesso_negado",
      email: raw.email,
      detalhe: "área admin",
    });
  }
  redirect("/?aviso=acesso");
}
