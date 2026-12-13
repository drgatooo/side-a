import { NextRequest, NextResponse } from "next/server";
import { getMixtapesCollection } from "@/lib/models/mixtape";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  if (!slug) {
    return NextResponse.json(
      { error: "Mixtape slug is required" },
      { status: 400 }
    );
  }

  try {
    const collection = await getMixtapesCollection();
    const mixtape = await collection.findOneAndUpdate(
      { slug },
      { $inc: { playsCount: 1 } },
      { returnDocument: "after" }
    );

    if (!mixtape) {
      return NextResponse.json(
        { error: "Mixtape not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(mixtape);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch mixtape" },
      { status: 500 }
    );
  }
}
