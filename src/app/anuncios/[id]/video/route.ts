import { attachTractorVideo } from "@/app/actions/tractor";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const formData = await request.formData();
    const result = await attachTractorVideo(id, formData);
    if ("error" in result) {
      return Response.json(result, { status: 400 });
    }
    return Response.json(result);
  } catch (error) {
    console.error("[uaishop] POST /anuncios/[id]/video", error);
    return Response.json(
      { error: "Não foi possível enviar o vídeo. O anúncio já foi salvo." },
      { status: 500 }
    );
  }
}
