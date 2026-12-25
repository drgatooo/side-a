import { NextResponse } from "next/server";
import {
  getMixtapesCollection,
  getSideBImagesCollection,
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

    if (!mixtape?.sideB?.hasImage) {
      return new NextResponse("Imagen no encontrada", { status: 404 });
    }

    if (!isSideBUnlocked(mixtape.sideB)) {
      return new NextResponse("Side B aún está sellado", { status: 403 });
    }

    const images = await getSideBImagesCollection();
    const image = await images.findOne({ slug });

    if (!image?.data) {
      return new NextResponse("Imagen no encontrada", { status: 404 });
    }

    const rawBytes = image.data.buffer;
    const len = image.data.length();
    const copy = new Uint8Array(len);
    copy.set(rawBytes.subarray(0, len));

    return new NextResponse(copy, {
      status: 200,
      headers: {
        "Content-Type": image.mimeType || "image/webp",
        "Content-Length": String(copy.byteLength),
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("Error serving Side B image:", error);
    return new NextResponse("Error obteniendo la imagen", { status: 500 });
  }
}
