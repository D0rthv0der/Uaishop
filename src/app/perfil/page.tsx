import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import ProfileFormClient from "./ProfileFormClient";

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
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto w-full">
      <div className="bg-white rounded-xl shadow-sm border border-earth-200 overflow-hidden">
        <div className="p-5 sm:p-8 border-b border-earth-100">
          <h1 className="text-2xl font-bold text-earth-900">Configurações de Perfil</h1>
          <p className="text-earth-500 mt-1">Gerencie suas informações pessoais e de segurança.</p>
        </div>

        <div className="p-5 sm:p-8">
          <ProfileFormClient user={user} />
        </div>
      </div>
      
    </div>
  );
}
