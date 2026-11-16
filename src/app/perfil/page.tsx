import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ProfileFormClient from "./ProfileFormClient";
import { PageCard, PageHeader, PageShell } from "@/components/PageHeader";
import { Breadcrumb } from "@/components/Breadcrumb";
import { loginPath } from "@/lib/loginPath";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ senha?: string }>;
}) {
  const session = await getSession();
  if (!session) {
    redirect(loginPath("/perfil"));
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      nome: true,
      sobrenome: true,
      email: true,
      telefone: true,
      cpf: true,
      cnpj: true,
      foto_perfil: true,
    },
  });

  if (!user) {
    redirect(loginPath("/perfil"));
  }

  const params = await searchParams;
  const senhaAtualizada = params.senha === "1";

  return (
    <PageShell narrow>
      <Breadcrumb items={[{ href: "/", label: "Início" }, { label: "Perfil" }]} />
      <PageHeader title="Meu perfil" />
      {senhaAtualizada && (
        <p className="mb-4 rounded-lg border border-primary-200 bg-primary-50 p-3 text-sm font-medium text-primary-800">
          Senha alterada com sucesso.
        </p>
      )}
      <PageCard>
        <ProfileFormClient user={user} />
      </PageCard>
    </PageShell>
  );
}
