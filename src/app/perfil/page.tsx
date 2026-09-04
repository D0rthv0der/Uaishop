import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ProfileFormClient from "./ProfileFormClient";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";

export default async function ProfilePage() {
  const session = await getSession();
  if (!session) {
    redirect("/auth/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
  });

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <PageShell narrow>
      <PageHeader
        title="Meu perfil"
        description="Seus dados e a senha da conta."
      />
      <PageCard>
        <ProfileFormClient user={user} />
      </PageCard>
    </PageShell>
  );
}
