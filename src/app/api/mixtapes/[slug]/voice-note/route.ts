import { NextResponse } from "next/server";
import {
  getMixtapesCollection,
  getVoiceNotesCollection,
  isSideBUnlocked,
} from "@/lib/models/mixtape";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug) {
    return new NextResponse("Slug requerido", { status: 400 });
  }

  try {
    const mixtapes = await getMixtapesCollection();
    const mixtape = await mixtapes.findOne(
      { slug },
      { projection: { sideB: 1 } }
    );

    if (!mixtape?.sideB?.hasVoiceNote) {
      return new NextResponse("Nota de voz no encontrada", { status: 404 });
    }

    if (!isSideBUnlocked(mixtape.sideB)) {
      return new NextResponse("Side B aún está sellado", { status: 403 });
    }

    const voiceNotes = await getVoiceNotesCollection();
    const voiceNote = await voiceNotes.findOne({ slug });

    if (!voiceNote?.data) {
      return new NextResponse("Audio no encontrado", { status: 404 });
    }

    const rawBytes = voiceNote.data.buffer;
    const len = voiceNote.data.length();
    const copy = new Uint8Array(len);
    copy.set(rawBytes.subarray(0, len));

    return new NextResponse(copy, {
      status: 200,
      headers: {
        "Content-Type": voiceNote.mimeType || "audio/webm",
        "Content-Length": String(copy.byteLength),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Error serving voice note:", error);
    return new NextResponse("Error obteniendo la nota de voz", { status: 500 });
  }
}
