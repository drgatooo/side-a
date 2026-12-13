import { NextRequest, NextResponse } from "next/server";

interface DeezerTrack {
  id: number;
  title: string;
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
    }));

    return NextResponse.json({ tracks });
  } catch {
    return NextResponse.json(
      { error: "Error connecting to Deezer API" },
      { status: 502 }
    );
  }
}
