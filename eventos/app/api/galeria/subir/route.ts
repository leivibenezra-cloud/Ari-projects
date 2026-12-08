import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { participante, prefijo } from "@/lib/galeria";

const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "video/mp4", "video/quicktime", "video/webm"];

/** Hands the browser a one-time token to upload straight to private storage, only into her own folder. */
export async function POST(req: Request) {
  const body = (await req.json()) as HandleUploadBody;
  try {
    const out = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname, payload) => {
        const evento = String(payload ?? "");
        const id = await participante(evento);
        if (!id || !pathname.startsWith(prefijo(evento, id))) throw new Error("No autorizado");
        return { allowedContentTypes: TIPOS, maximumSizeInBytes: 250 * 1024 * 1024, addRandomSuffix: true, validUntil: Date.now() + 30 * 60e3 };
      },
    });
    return NextResponse.json(out);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Error" }, { status: 400 });
  }
}
