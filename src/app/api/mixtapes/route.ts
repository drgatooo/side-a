import { NextRequest, NextResponse } from "next/server";
import { Binary } from "mongodb";
import { nanoid } from "nanoid";
import {
  createMixtapeSchema,
  getMixtapesCollection,
  getSideBImagesCollection,
  getVoiceNotesCollection,
  isSideBUnlocked,
  SideBDocument,
} from "@/lib/models/mixtape";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export async function GET(request: NextRequest) {
  const slugsParam = request.nextUrl.searchParams.get("slugs");
  if (!slugsParam) {
    return NextResponse.json({ mixtapes: [] });
  }

  const slugs = Array.from(
    new Set(
      slugsParam
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0 && s.length <= 24)
    )
  ).slice(0, 50);

  if (slugs.length === 0) {
    return NextResponse.json({ mixtapes: [] });
  }

  try {
    const collection = await getMixtapesCollection();
    const docs = await collection
      .find(
        { slug: { $in: slugs } },
        {
          projection: {
            _id: 0,
            slug: 1,
            title: 1,
            sender: 1,
            recipient: 1,
            theme: 1,
            tracks: 1,
            sideB: 1,
          },
        }
      )
      .toArray();

    const mixtapes = docs.map((doc) => ({
      slug: doc.slug,
      title: doc.title,
      sender: doc.sender,
      recipient: doc.recipient,
      theme: doc.theme,
      trackCount: Array.isArray(doc.tracks) ? doc.tracks.length : 0,
      hasSideB: Boolean(doc.sideB),
      sideBUnlockAt: doc.sideB?.unlockAt
        ? new Date(doc.sideB.unlockAt).toISOString()
        : undefined,
      sideBUnlocked: doc.sideB ? isSideBUnlocked(doc.sideB) : false,
    }));

    return NextResponse.json({ mixtapes });
  } catch (error) {
    console.error("Error fetching saved mixtapes:", error);
    return NextResponse.json(
      { error: "No se pudieron cargar las cintas guardadas" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  // Validación básica de Origin en producción
  if (process.env.NODE_ENV === "production") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host");
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json(
            { error: "Origen no permitido" },
            { status: 403 }
          );
        }
      } catch {
        return NextResponse.json(
          { error: "Origen inválido" },
          { status: 403 }
        );
      }
    }
  }

  // Rate limit: máx. 5 cintas por IP cada 10 minutos
  const ip = getClientIp(request);
  const { allowed, retryAfterSeconds } = checkRateLimit(
    `create:${ip}`,
    5,
    10 * 60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      {
        error:
          "Has grabado varias cintas seguidas. Espera unos minutos antes de crear otra.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSeconds) },
      }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  // Honeypot: si el campo oculto viene relleno, es un bot
  if (
    body &&
    typeof body === "object" &&
    "website" in body &&
    typeof (body as { website?: unknown }).website === "string" &&
    (body as { website: string }).website.trim().length > 0
  ) {
    return NextResponse.json(
      { error: "No se pudo guardar la cinta." },
      { status: 400 }
    );
  }

  const parsed = createMixtapeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  try {
    const collection = await getMixtapesCollection();
    const slug = nanoid(6);

    const tracksWithIsrc = await Promise.all(
      parsed.data.tracks.map(async (track) => {
        if (track.isrc) return track;
        try {
          const res = await fetch(
            `https://api.deezer.com/track/${track.deezerId}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const detail = (await res.json()) as { isrc?: string };
            if (detail.isrc) {
              return { ...track, isrc: detail.isrc };
            }
          }
        } catch {
          // Ignorar fallo puntual al obtener ISRC
        }
        return track;
      })
    );

    const { sideB: sideBInput, ...mixtapeFields } = parsed.data;
    let sideBDoc: SideBDocument | undefined;

    if (sideBInput) {
      let sideBTrack = sideBInput.track;
      if (sideBTrack && !sideBTrack.isrc) {
        try {
          const res = await fetch(
            `https://api.deezer.com/track/${sideBTrack.deezerId}`,
            { cache: "no-store" }
          );
          if (res.ok) {
            const detail = (await res.json()) as { isrc?: string };
            if (detail.isrc) {
              sideBTrack = { ...sideBTrack, isrc: detail.isrc };
            }
          }
        } catch {
          // Ignorar fallo puntual al obtener ISRC de Side B
        }
      }

      if (sideBInput.voiceNote) {
        const audioBuffer = Buffer.from(sideBInput.voiceNote.dataBase64, "base64");
        const voiceNotesCollection = await getVoiceNotesCollection();
        await voiceNotesCollection.insertOne({
          slug,
          mimeType: sideBInput.voiceNote.mimeType,
          duration: Math.round(sideBInput.voiceNote.duration * 10) / 10,
          data: new Binary(audioBuffer),
          createdAt: new Date(),
        });
      }

      if (sideBInput.image) {
        const imageBuffer = Buffer.from(sideBInput.image.dataBase64, "base64");
        const imagesCollection = await getSideBImagesCollection();
        await imagesCollection.insertOne({
          slug,
          mimeType: sideBInput.image.mimeType,
          data: new Binary(imageBuffer),
          createdAt: new Date(),
        });
      }

      sideBDoc = {
        unlockAt: new Date(sideBInput.unlockAt),
        unlockTimezone: sideBInput.unlockTimezone,
        note: sideBInput.note.trim() || undefined,
        track: sideBTrack,
        hasVoiceNote: Boolean(sideBInput.voiceNote),
        voiceNoteDuration: sideBInput.voiceNote
          ? Math.round(sideBInput.voiceNote.duration * 10) / 10
          : undefined,
        voiceNoteMimeType: sideBInput.voiceNote?.mimeType,
        hasImage: Boolean(sideBInput.image),
        imageMimeType: sideBInput.image?.mimeType,
      };
    }

    const doc = {
      slug,
      ...mixtapeFields,
      tracks: tracksWithIsrc,
      ...(sideBDoc ? { sideB: sideBDoc } : {}),
      playsCount: 0,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(doc);

    return NextResponse.json(
      {
        _id: result.insertedId,
        ...doc,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to save mixtape" },
      { status: 500 }
    );
  }
}
