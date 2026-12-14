import { Collection, ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";

export const trackSchema = z.object({
  deezerId: z.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  artist: z.string().trim().min(1).max(200),
  albumCover: z.string().url(),
  previewUrl: z.string().url(),
  duration: z.number().int().nonnegative(),
  isrc: z.string().trim().optional(),
  youtubeVideoId: z.string().trim().optional(),
});

export const createMixtapeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  sender: z.string().trim().min(1).max(80),
  recipient: z.string().trim().min(1).max(80),
  note: z.string().trim().max(280).default(""),
  signOff: z.string().trim().max(40).default("Firmado,"),
  theme: z.string().trim().min(1).max(60),
  tracks: z.array(trackSchema).min(1).max(4),
});

export type Track = z.infer<typeof trackSchema>;
export type CreateMixtapeInput = z.infer<typeof createMixtapeSchema>;

export interface MixtapeDocument {
  _id?: ObjectId;
  slug: string;
  title: string;
  sender: string;
  recipient: string;
  note: string;
  signOff?: string;
  theme: string;
  tracks: Track[];
  playsCount: number;
  createdAt: Date;
}

export async function getMixtapesCollection(): Promise<
  Collection<MixtapeDocument>
> {
  const db = await getDb();
  return db.collection<MixtapeDocument>("mixtapes");
}

export async function ensureMixtapeIndexes(): Promise<void> {
  const collection = await getMixtapesCollection();
  await Promise.all([
    collection.createIndex({ slug: 1 }, { unique: true }),
    collection.createIndex({ createdAt: -1 }),
  ]);
}
