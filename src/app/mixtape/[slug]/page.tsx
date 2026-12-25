import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CassetteTheme } from "@/components/Cassette";
import { MixtapePlayer, PublicMixtape, PublicSideB } from "@/components/MixtapePlayer";
import { getMixtapesCollection, isSideBUnlocked } from "@/lib/models/mixtape";

export const instant = false;

interface PageProps {
  params: Promise<{ slug: string }>;
}

const VALID_THEMES: CassetteTheme[] = ["orange", "smoke", "lilac", "walkman"];

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  await connection();
  const { slug } = await params;

  let title = "SideA · Una cinta para ti";
  let description = "Escucha esta cinta personalizada en SideA.";

  try {
    const collection = await getMixtapesCollection();
    const doc = await collection.findOne(
      { slug },
      { projection: { title: 1, sender: 1, recipient: 1 } }
    );

    if (doc) {
      title = `${doc.title} · SideA`;
      description = `Una cinta de ${doc.sender} para ${doc.recipient}.`;
    }
  } catch {
    // Mantener metadatos por defecto si falla la consulta
  }

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: "SideA",
      type: "music.playlist",
      images: [
        {
          url: "/logo.png",
          width: 512,
          height: 512,
          alt: "SideA",
        },
      ],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: ["/logo.png"],
    },
  };
}

export default async function MixtapePage({ params }: PageProps) {
  await connection();
  const { slug } = await params;
  const collection = await getMixtapesCollection();

  const doc = await collection.findOneAndUpdate(
    { slug },
    { $inc: { playsCount: 1 } },
    { returnDocument: "after" }
  );

  if (!doc) {
    notFound();
  }

  const theme: CassetteTheme = VALID_THEMES.includes(
    doc.theme as CassetteTheme
  )
    ? (doc.theme as CassetteTheme)
    : "orange";

  let sideB: PublicSideB | undefined;
  if (doc.sideB) {
    const unlocked = isSideBUnlocked(doc.sideB);
    sideB = {
      unlockAt: new Date(doc.sideB.unlockAt).toISOString(),
      unlockTimezone: doc.sideB.unlockTimezone,
      unlocked,
      hasVoiceNote: doc.sideB.hasVoiceNote,
      voiceNoteDuration: doc.sideB.voiceNoteDuration,
      hasImage: Boolean(doc.sideB.hasImage),
      hasHiddenTrack: Boolean(doc.sideB.track),
      hasNote: Boolean(doc.sideB.note),
      ...(unlocked
        ? {
            note: doc.sideB.note,
            track: doc.sideB.track,
          }
        : {}),
    };
  }

  const mixtape: PublicMixtape = {
    slug: doc.slug,
    title: doc.title,
    sender: doc.sender,
    recipient: doc.recipient,
    note: doc.note,
    signOff: doc.signOff || "Firmado,",
    theme,
    tracks: doc.tracks,
    sideB,
    playsCount: doc.playsCount,
  };

  return (
    <main className="flex-1">
      <MixtapePlayer mixtape={mixtape} />
    </main>
  );
}
