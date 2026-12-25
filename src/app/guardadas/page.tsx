"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Cassette, CassetteTheme } from "@/components/Cassette";
import { Button } from "@/components/ui/Button";

const SAVED_STORAGE_KEY = "sidea_saved_mixtapes";
const SAVED_CACHE_KEY = "sidea_saved_mixtapes_cache";

interface SavedMixtapeSummary {
  slug: string;
  title: string;
  sender: string;
  recipient: string;
  theme: CassetteTheme;
  trackCount: number;
  hasSideB?: boolean;
  sideBUnlockAt?: string;
  sideBUnlocked?: boolean;
}

const VALID_THEMES: CassetteTheme[] = ["orange", "smoke", "lilac", "walkman"];

function normalizeTheme(value: unknown): CassetteTheme {
  return VALID_THEMES.includes(value as CassetteTheme)
    ? (value as CassetteTheme)
    : "orange";
}

export default function SavedMixtapesPage() {
  const [mixtapes, setMixtapes] = useState<SavedMixtapeSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSaved() {
      let slugs: string[] = [];
      try {
        const raw = localStorage.getItem(SAVED_STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];
        slugs = Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === "string")
          : [];
      } catch {
        slugs = [];
      }

      if (slugs.length === 0) {
        if (!cancelled) {
          setMixtapes([]);
          setIsLoading(false);
        }
        return;
      }

      // Leer caché local si existe para mostrar de inmediato
      try {
        const rawCache = localStorage.getItem(SAVED_CACHE_KEY);
        const parsedCache: unknown = rawCache ? JSON.parse(rawCache) : {};
        if (
          parsedCache &&
          typeof parsedCache === "object" &&
          !Array.isArray(parsedCache)
        ) {
          const cacheMap = parsedCache as Record<string, SavedMixtapeSummary>;
          const cachedItems = slugs
            .map((slug) => cacheMap[slug])
            .filter((item): item is SavedMixtapeSummary => Boolean(item));
          if (cachedItems.length > 0 && !cancelled) {
            setMixtapes(cachedItems);
          }
        }
      } catch {
        // Ignorar caché corrupta
      }

      // Sincronizar con la API
      try {
        const res = await fetch(
          `/api/mixtapes?slugs=${encodeURIComponent(slugs.join(","))}`
        );
        if (!res.ok) throw new Error("Fetch failed");
        const data = (await res.json()) as {
          mixtapes?: Array<{
            slug: string;
            title: string;
            sender: string;
            recipient: string;
            theme: string;
            trackCount: number;
            hasSideB?: boolean;
            sideBUnlockAt?: string;
            sideBUnlocked?: boolean;
          }>;
        };

        const freshList: SavedMixtapeSummary[] = (data.mixtapes ?? []).map(
          (m) => ({
            slug: m.slug,
            title: m.title,
            sender: m.sender,
            recipient: m.recipient,
            theme: normalizeTheme(m.theme),
            trackCount: m.trackCount,
            hasSideB: m.hasSideB,
            sideBUnlockAt: m.sideBUnlockAt,
            sideBUnlocked: m.sideBUnlocked,
          })
        );

        // Mantener el orden en que fueron guardadas
        const bySlug = new Map(freshList.map((m) => [m.slug, m]));
        const ordered = slugs
          .map((s) => bySlug.get(s))
          .filter((m): m is SavedMixtapeSummary => Boolean(m));

        if (!cancelled) {
          setMixtapes(ordered);
          setSyncError(false);
        }

        try {
          const cacheObj: Record<string, SavedMixtapeSummary> = {};
          for (const item of ordered) {
            cacheObj[item.slug] = item;
          }
          localStorage.setItem(SAVED_CACHE_KEY, JSON.stringify(cacheObj));
        } catch {
          // Ignorar errores de cuota de almacenamiento
        }
      } catch {
        if (!cancelled) {
          setSyncError(true);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadSaved();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRemove = (slug: string) => {
    setMixtapes((prev) => prev.filter((m) => m.slug !== slug));
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
      localStorage.setItem(
        SAVED_STORAGE_KEY,
        JSON.stringify(list.filter((s) => s !== slug))
      );

      const rawCache = localStorage.getItem(SAVED_CACHE_KEY);
      if (rawCache) {
        const cache = JSON.parse(rawCache) as Record<
          string,
          SavedMixtapeSummary
        >;
        delete cache[slug];
        localStorage.setItem(SAVED_CACHE_KEY, JSON.stringify(cache));
      }
    } catch {
      // Ignorar errores de almacenamiento
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      <AppHeader
        rightSlot={
          <Link href="/">
            <Button type="button" variant="secondary" icon="add">
              Nueva cinta
            </Button>
          </Link>
        }
      />

      <div className="flex-1">
        <div className="mb-8 border-b border-(--surface-border) pb-5">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-(--foreground)/50">
            Colección local
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl">
            Cintas guardadas
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-(--foreground)/65">
            Las cintas que marcaste como favoritas en este dispositivo. No
            usamos cuentas, así que esta lista vive solo en tu navegador.
          </p>
        </div>

        {syncError && (
          <p
            role="status"
            className="mb-6 rounded-xl border border-(--surface-border) bg-(--surface) px-4 py-3 text-xs text-(--foreground)/70"
          >
            No pudimos actualizar los datos desde el servidor. Mostrando la
            información guardada en este dispositivo.
          </p>
        )}

        {isLoading && mixtapes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="material-symbols-rounded animate-spin text-2xl text-(--foreground)/50">
              progress_activity
            </span>
            <p className="mt-3 text-sm text-(--foreground)/60">
              Buscando tus cintas...
            </p>
          </div>
        ) : mixtapes.length === 0 ? (
          <div className="rounded-2xl border border-(--surface-border) bg-(--surface) p-10 text-center">
            <p className="font-serif text-xl font-bold text-(--foreground)">
              Todavía no has guardado ninguna cinta.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-(--foreground)/65">
              Cuando alguien te comparta una cinta y pulses en Guardar,
              aparecerá aquí para que puedas volver a escucharla.
            </p>
            <div className="mt-6">
              <Link href="/">
                <Button type="button" variant="primary" icon="album">
                  Grabar mi propia cinta
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {mixtapes.map((mixtape) => (
              <article
                key={mixtape.slug}
                className="flex flex-col justify-between rounded-2xl border border-(--surface-border) bg-(--surface) p-4 transition-colors hover:border-(--foreground)/40"
              >
                <Link href={`/mixtape/${mixtape.slug}`} className="block">
                  <div className="mb-4 flex justify-center">
                    <Cassette
                      theme={mixtape.theme}
                      title={mixtape.title}
                      recipient={mixtape.recipient}
                      trackCount={mixtape.trackCount}
                      size="sm"
                    />
                  </div>
                  <h3 className="truncate font-serif text-lg font-bold text-(--foreground)">
                    {mixtape.title}
                  </h3>
                  <p className="mt-1 truncate text-xs text-(--foreground)/65">
                    De {mixtape.sender} para {mixtape.recipient}
                  </p>
                </Link>

                <div className="mt-4 flex items-center justify-between border-t border-(--surface-border) pt-3">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] text-(--foreground)/50">
                      {String(mixtape.trackCount).padStart(2, "0")} canciones
                    </span>
                    {mixtape.hasSideB && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-(--surface-border) px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-wider text-(--foreground)/65">
                        <span className="material-symbols-rounded text-[11px]">
                          {mixtape.sideBUnlocked ? "flip_camera_android" : "lock_clock"}
                        </span>
                        Side B
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleRemove(mixtape.slug)}
                      aria-label={`Quitar ${mixtape.title} de guardadas`}
                      className="cursor-pointer rounded-lg px-2 py-1 text-xs text-(--foreground)/55 transition-colors hover:bg-(--foreground)/5 hover:text-(--foreground)"
                    >
                      Quitar
                    </button>
                    <Link
                      href={`/mixtape/${mixtape.slug}`}
                      className="rounded-lg border border-(--surface-border) px-2.5 py-1 text-xs font-semibold text-(--foreground) transition-colors hover:border-(--foreground)"
                    >
                      Escuchar
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <AppFooter />
    </main>
  );
}
