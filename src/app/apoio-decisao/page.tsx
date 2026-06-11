import { prisma } from "@/lib/prisma";
import DecisionClient from "./DecisionClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ApoioDecisaoPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  const tractors = await prisma.tractor.findMany({
    where: { is_active: true },
    include: {
      model: { include: { brand: true } },
      images: { take: 1 },
    },
  });

  return (
    <div className="bg-earth-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-extrabold text-earth-900 mb-6">Apoio à Decisão</h1>
        <p className="text-earth-600 mb-8 max-w-3xl">
          Não tem certeza de qual trator é o ideal para você? Responda algumas perguntas sobre a sua propriedade e o nosso sistema recomendará as melhores opções disponíveis no catálogo.
        </p>

        <DecisionClient tractors={tractors} />
      </div>
    </div>
  );
}
