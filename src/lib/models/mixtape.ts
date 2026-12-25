import { Binary, Collection, ObjectId } from "mongodb";
import { z } from "zod";
import { getDb } from "@/lib/mongodb";
import { isValidTimezone } from "@/lib/timezone";

export const MAX_VOICE_NOTE_SECONDS = 15;
export const MAX_VOICE_NOTE_BYTES = 300 * 1024; // 300 KB
export const MAX_SIDE_B_IMAGE_BYTES = 300 * 1024; // 300 KB

export const ALLOWED_VOICE_MIME_TYPES = [
  "audio/webm",
  "audio/mp4",
  "audio/ogg",
  "audio/wav",
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function normalizeVoiceMimeType(raw: string): string {
  return raw.split(";")[0].trim().toLowerCase();
}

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

export const voiceNoteInputSchema = z
  .object({
    mimeType: z
      .string()
      .trim()
      .transform(normalizeVoiceMimeType)
      .refine(
        (val): val is (typeof ALLOWED_VOICE_MIME_TYPES)[number] =>
          (ALLOWED_VOICE_MIME_TYPES as readonly string[]).includes(val),
        { message: "Formato de audio no permitido." }
      ),
    dataBase64: z.string().trim().min(1),
    duration: z.number().finite().positive().max(MAX_VOICE_NOTE_SECONDS + 1),
  })
  .refine(
    (val) => {
      try {
        const bytes = Buffer.from(val.dataBase64, "base64");
        return bytes.length > 0 && bytes.length <= MAX_VOICE_NOTE_BYTES;
      } catch {
        return false;
      }
    },
    { message: "La nota de voz supera el tamaño máximo permitido." }
  );

export const sideBImageInputSchema = z
  .object({
    mimeType: z
      .string()
      .trim()
      .transform((val) => val.toLowerCase())
      .refine(
        (val): val is (typeof ALLOWED_IMAGE_MIME_TYPES)[number] =>
          (ALLOWED_IMAGE_MIME_TYPES as readonly string[]).includes(val),
        { message: "Formato de imagen no permitido." }
      ),
    dataBase64: z.string().trim().min(1),
  })
  .refine(
    (val) => {
      try {
        const bytes = Buffer.from(val.dataBase64, "base64");
        return bytes.length > 0 && bytes.length <= MAX_SIDE_B_IMAGE_BYTES;
      } catch {
        return false;
      }
    },
    { message: "La imagen supera el tamaño máximo permitido (300 KB)." }
  );

export const sideBInputSchema = z
  .object({
    unlockAt: z
      .string()
      .trim()
      .refine((val) => !Number.isNaN(new Date(val).getTime()), {
        message: "La fecha de apertura no es válida.",
      }),
    unlockTimezone: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .refine((val) => isValidTimezone(val), {
        message: "La zona horaria no es válida.",
      }),
    note: z.string().trim().max(280).default(""),
    track: trackSchema.optional(),
    voiceNote: voiceNoteInputSchema.optional(),
    image: sideBImageInputSchema.optional(),
  })
  .refine(
    (val) =>
      Boolean(val.note.trim() || val.track || val.voiceNote || val.image),
    {
      message:
        "Añade al menos una nota de voz, una imagen, una posdata o una canción secreta al Side B.",
    }
  );

export const createMixtapeSchema = z.object({
  title: z.string().trim().min(1).max(120),
  sender: z.string().trim().min(1).max(80),
  recipient: z.string().trim().min(1).max(80),
  note: z.string().trim().max(280).default(""),
  signOff: z.string().trim().max(40).default("Firmado,"),
  theme: z.string().trim().min(1).max(60),
  tracks: z.array(trackSchema).min(1).max(4),
  sideB: sideBInputSchema.optional(),
});

export type Track = z.infer<typeof trackSchema>;
export type CreateMixtapeInput = z.infer<typeof createMixtapeSchema>;
export type VoiceNoteInput = z.infer<typeof voiceNoteInputSchema>;
export type SideBInput = z.infer<typeof sideBInputSchema>;

export interface SideBDocument {
  unlockAt: Date;
  unlockTimezone: string;
  note?: string;
  track?: Track;
  hasVoiceNote: boolean;
  voiceNoteDuration?: number;
  voiceNoteMimeType?: string;
  hasImage?: boolean;
  imageMimeType?: string;
}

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
  sideB?: SideBDocument;
  playsCount: number;
  createdAt: Date;
}

export interface VoiceNoteDocument {
  _id?: ObjectId;
  slug: string;
  mimeType: string;
  duration: number;
  data: Binary;
  createdAt: Date;
}

export interface SideBImageDocument {
  _id?: ObjectId;
  slug: string;
  mimeType: string;
  data: Binary;
  createdAt: Date;
}

export function isSideBUnlocked(sideB?: SideBDocument | null): boolean {
  if (!sideB) return false;
  return Date.now() >= new Date(sideB.unlockAt).getTime();
}

export async function getMixtapesCollection(): Promise<
  Collection<MixtapeDocument>
> {
  const db = await getDb();
  return db.collection<MixtapeDocument>("mixtapes");
}

export async function getVoiceNotesCollection(): Promise<
  Collection<VoiceNoteDocument>
> {
  const db = await getDb();
  return db.collection<VoiceNoteDocument>("voice_notes");
}

export async function getSideBImagesCollection(): Promise<
  Collection<SideBImageDocument>
> {
  const db = await getDb();
  return db.collection<SideBImageDocument>("side_b_images");
}

export async function ensureMixtapeIndexes(): Promise<void> {
  const [mixtapes, voiceNotes, sideBImages] = await Promise.all([
    getMixtapesCollection(),
    getVoiceNotesCollection(),
    getSideBImagesCollection(),
  ]);
  await Promise.all([
    mixtapes.createIndex({ slug: 1 }, { unique: true }),
    mixtapes.createIndex({ createdAt: -1 }),
    voiceNotes.createIndex({ slug: 1 }, { unique: true }),
    sideBImages.createIndex({ slug: 1 }, { unique: true }),
  ]);
}
