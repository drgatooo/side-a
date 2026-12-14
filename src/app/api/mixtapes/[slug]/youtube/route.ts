import { NextRequest, NextResponse } from "next/server";
import yts from "yt-search";
import { getMixtapesCollection, Track } from "@/lib/models/mixtape";

async function searchYoutube(query: string): Promise<string | null> {
  try {
    const result = await yts(query);
    return result.videos?.[0]?.videoId ?? null;
  } catch {
    return null;
  }
}

async function resolveYoutubeId(track: Track): Promise<string | null> {
  if (track.youtubeVideoId) return track.youtubeVideoId;

  if (track.isrc) {
    const query = `\\"${track.isrc}\\"`;
    console.log(`PERFORMING ISRC SEARCH FOR ${track.title}:`, query);
    const byIsrc = await searchYoutube(query);
    if (byIsrc) {
      console.log("FOUND YOUTUBE VIDEO BY ISRC", byIsrc);
      return byIsrc;
    }
  }

  const query = `${track.artist} - ${track.title} Audio`;
  console.log(`PERFORMING AUDIO SEARCH FOR ${track.title}:`, query);
  return searchYoutube(query);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const collection = await getMixtapesCollection();

  const mixtape = await collection.findOne({ slug });
  if (!mixtape) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const tracks = mixtape.tracks;
  let updated = false;

  const resolvedTracks = await Promise.all(
    tracks.map(async (track) => {
      if (track.youtubeVideoId) return track;
      const videoId = await resolveYoutubeId(track);
      if (videoId) {
        updated = true;
        return { ...track, youtubeVideoId: videoId };
      }
      return track;
    })
  );

  if (updated) {
    await collection.updateOne({ slug }, { $set: { tracks: resolvedTracks } });
  }

  const videoIds = resolvedTracks
    .map((t) => t.youtubeVideoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) {
    const first = tracks[0];
    const fallbackQuery = encodeURIComponent(
      first ? `${first.artist} ${first.title}` : mixtape.title
    );
    return NextResponse.redirect(
      `https://www.youtube.com/results?search_query=${fallbackQuery}`
    );
  }

  return NextResponse.redirect(
    `https://www.youtube.com/watch_videos?title=${encodeURIComponent(mixtape.title)}&video_ids=${videoIds.join(",")}`
  );
}
