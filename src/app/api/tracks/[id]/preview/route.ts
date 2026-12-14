import { NextResponse } from "next/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  try {
    const res = await fetch(`https://api.deezer.com/track/${id}`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return new NextResponse("Track no encontrado", { status: 404 });
    }

    const data = (await res.json()) as { preview?: string };

    if (!data.preview) {
      return new NextResponse("Sin vista previa disponible", { status: 404 });
    }

    return NextResponse.redirect(data.preview, 302);
  } catch {
    return new NextResponse("Error obteniendo audio", { status: 500 });
  }
}
