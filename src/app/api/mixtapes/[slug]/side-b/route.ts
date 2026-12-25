import { NextResponse } from "next/server";
import {
  getMixtapesCollection,
  isSideBUnlocked,
} from "@/lib/models/mixtape";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: "Slug requerido" }, { status: 400 });
  }

  try {
    const mixtapes = await getMixtapesCollection();
    const doc = await mixtapes.findOne(
      { slug },
      { projection: { sideB: 1 } }
    );

    if (!doc?.sideB) {
      return NextResponse.json(
        { error: "Esta cinta no tiene Side B" },
        { status: 404 }
      );
    }

    const unlocked = isSideBUnlocked(doc.sideB);
    const base = {
      unlockAt: new Date(doc.sideB.unlockAt).toISOString(),
      unlockTimezone: doc.sideB.unlockTimezone,
      unlocked,
      hasVoiceNote: doc.sideB.hasVoiceNote,
      voiceNoteDuration: doc.sideB.voiceNoteDuration,
      hasImage: Boolean(doc.sideB.hasImage),
      hasHiddenTrack: Boolean(doc.sideB.track),
      hasNote: Boolean(doc.sideB.note),
    };

    if (!unlocked) {
      return NextResponse.json(base);
    }

    return NextResponse.json({
      ...base,
      note: doc.sideB.note,
      track: doc.sideB.track,
    });
  } catch (error) {
    console.error("Error fetching Side B:", error);
    return NextResponse.json(
      { error: "No se pudo consultar Side B" },
      { status: 500 }
    );
  }
}
