import { prisma } from "@/lib/prisma";
import ComparatorClient from "./ComparatorClient";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function CompararPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  const tractors = await prisma.tractor.findMany({
    where: { is_active: true },
    include: {
      model: { include: { brand: true } },
      images: { take: 1 },
    },
    orderBy: { created_at: "desc" },
  });

  return (
    <div className="bg-earth-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-extrabold text-earth-900 mb-6">Comparador de Tratores</h1>
        <p className="text-earth-600 mb-8 max-w-3xl">
          Selecione até 3 tratores abaixo para comparar suas especificações lado a lado e decidir qual atende melhor às necessidades da sua propriedade rural.
        </p>

        <ComparatorClient tractors={tractors} />
      </div>
    </div>
  );
}
