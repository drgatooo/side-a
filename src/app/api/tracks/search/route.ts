import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

interface DeezerTrack {
  id: number;
  title: string;
  duration?: number;
  preview?: string;
  artist?: {
    name?: string;
  };
  album?: {
    cover_medium?: string;
    cover?: string;
  };
}

interface DeezerSearchResponse {
  data?: DeezerTrack[];
}

export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const { allowed, retryAfterSeconds } = checkRateLimit(
    `search:${ip}`,
    30,
    60 * 1000
  );
  if (!allowed) {
    return NextResponse.json(
      { error: "Demasiadas búsquedas seguidas. Espera un momento." },
      {
        status: 429,
        headers: { "Retry-After": String(retryAfterSeconds) },
      }
    );
  }

  const q = request.nextUrl.searchParams.get("q")?.trim();

  if (!q) {
    return NextResponse.json(
      { error: "Query parameter 'q' is required" },
      { status: 400 }
    );
  }

  try {
    const response = await fetch(
      `https://api.deezer.com/search?q=${encodeURIComponent(q)}`,
      { cache: "no-store" }
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch tracks from Deezer" },
        { status: response.status }
      );
    }

    const json = (await response.json()) as DeezerSearchResponse;
    const tracks = (json.data ?? []).map((track) => ({
      id: track.id,
      title: track.title,
      artist: track.artist?.name ?? "",
      albumCover: track.album?.cover_medium ?? track.album?.cover ?? "",
      previewUrl: track.preview ?? "",
      duration: track.duration ?? 30,
    }));

    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json(
      { error: "Error connecting to Deezer API" },
      { status: 502 }
    );
  }
}
