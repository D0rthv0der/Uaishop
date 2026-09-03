import { createTractor } from "@/app/actions/tractor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const result = await createTractor(formData);
    if ("error" in result) {
      return Response.json(result, { status: 400 });
    }
    return Response.json(result);
  } catch (error) {
    console.error("[uaishop] POST /anuncios/novo/enviar", error);
    return Response.json(
      { error: "Não foi possível publicar o anúncio. Tente novamente." },
      { status: 500 }
    );
  }
}
