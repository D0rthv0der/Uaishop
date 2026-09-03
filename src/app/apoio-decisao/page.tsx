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
      tipo_servico: true,
      images: { take: 1 },
    },
  });

  return (
    <div className="bg-earth-50 min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-10 max-w-2xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-earth-900 mb-3">
            Apoio à Decisão
          </h1>
          <p className="text-earth-600">
            Responda o questionário passo a passo sobre a sua fazenda. No final,
            recomendamos os tratores mais adequados do catálogo.
          </p>
        </div>

        <DecisionClient
          tractors={tractors.map((t) => ({
            ...t,
            tipo_servico: t.tipo_servico.nome,
          }))}
        />
      </div>
    </div>
  );
}
