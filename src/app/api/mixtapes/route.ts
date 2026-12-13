import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import {
  createMixtapeSchema,
  getMixtapesCollection,
} from "@/lib/models/mixtape";

export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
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
    const doc = {
      slug,
      ...parsed.data,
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
