import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ADMIN_HOME } from "@/lib/adminGate";
import { safeNextPath } from "@/lib/safeNextPath";
import LoginForm from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; recuperada?: string; aviso?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  if (session) {
    if (session.isAdmin) redirect(ADMIN_HOME);
    redirect(safeNextPath(params.next) ?? "/");
  }

  return <LoginForm />;
}
