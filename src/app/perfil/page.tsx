import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import ProfileFormClient from "./ProfileFormClient";
import { logoutAction } from "@/app/actions/auth";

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
      
      <div className="flex justify-center gap-3 pt-8">
        <Link href="/" className="bg-white border border-earth-300 text-earth-700 hover:bg-earth-50 px-8 py-3 rounded-full font-bold transition-colors shadow-sm">
          Voltar
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="bg-white border border-red-200 text-red-600 hover:bg-red-50 px-8 py-3 rounded-full font-bold transition-colors shadow-sm"
          >
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}
