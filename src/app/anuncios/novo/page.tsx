import { prisma } from "@/lib/prisma";
import TractorForm from "./TractorForm";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function NovoAnuncioPage() {
  const session = await getSession();
  
  if (!session) {
    redirect("/auth/register");
  }

  const [marcas, tiposServico, estados] = await Promise.all([
    prisma.brand.findMany({
      where: { is_active: true },
      orderBy: { nome: "asc" },
    }),
    prisma.tipoServico.findMany({ orderBy: { nome: "asc" } }),
    prisma.estado.findMany({ orderBy: { nome: "asc" } }),
  ]);

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-12 px-4 sm:px-6 lg:px-8">
      <div className="bg-white p-4 sm:p-8 rounded-lg shadow-md border border-earth-200">
        <h1 className="text-2xl sm:text-3xl font-bold text-earth-900 mb-6">Anunciar Trator</h1>
        <p className="text-earth-600 mb-8">Preencha os detalhes abaixo para criar o seu anúncio. Os dados técnicos ajudam outros produtores a encontrarem o que precisam.</p>
        
        <TractorForm marcas={marcas} tiposServico={tiposServico} estados={estados} />
      </div>
    </div>
  );
}
