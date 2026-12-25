
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Cassette, CassetteTheme } from "@/components/Cassette";
import { Button } from "@/components/ui/Button";
import { formatUnlockDate } from "@/lib/timezone";

export interface PublicTrack {
  deezerId: number;
  title: string;
  artist: string;
  albumCover: string;
  previewUrl: string;
  duration: number;
}

export interface PublicSideB {
  unlockAt: string;
  unlockTimezone: string;
  unlocked: boolean;
  hasVoiceNote: boolean;
  voiceNoteDuration?: number;
  hasImage: boolean;
  hasHiddenTrack: boolean;
  hasNote: boolean;
  note?: string;
  track?: PublicTrack;
}

export interface PublicMixtape {
  slug: string;
  title: string;
  sender: string;
  recipient: string;
  note: string;
  signOff?: string;
  theme: CassetteTheme;
  tracks: PublicTrack[];
  sideB?: PublicSideB;
  playsCount: number;
}

function formatCountdown(targetIso: string, nowMs: number): string {
  const diff = Math.max(0, new Date(targetIso).getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  const hh = String(hours).padStart(2, "0");
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");

  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

const SAVED_STORAGE_KEY = "sidea_saved_mixtapes";

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "00:00";

  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const CROSSFADE_SECONDS = 3;

export function MixtapePlayer({
  mixtape,
}: {
  mixtape: PublicMixtape;
}) {
  const audioARef = useRef<HTMLAudioElement>(null);
  const audioBRef = useRef<HTMLAudioElement>(null);
  const playAfterSourceChangeRef = useRef(false);
  const crossfadingRef = useRef(false);

  const [activeDeck, setActiveDeck] = useState<"A" | "B">("A");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [isSaved, setIsSaved] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [saveError, setSaveError] = useState(false);

  // Side B state
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const hiddenTrackAudioRef = useRef<HTMLAudioElement>(null);
  const [activeSide, setActiveSide] = useState<"A" | "B">("A");
  const [sideBState, setSideBState] = useState<PublicSideB | undefined>(
    mixtape.sideB
  );
  const [nowMs, setNowMs] = useState<number | null>(null);
  const [isFetchingSideB, setIsFetchingSideB] = useState(false);
  const [isVoicePlaying, setIsVoicePlaying] = useState(false);
  const [voiceCurrentTime, setVoiceCurrentTime] = useState(0);
  const [voiceDuration, setVoiceDuration] = useState(
    mixtape.sideB?.voiceNoteDuration || 15
  );
  const [isHiddenPlaying, setIsHiddenPlaying] = useState(false);
  const [hiddenCurrentTime, setHiddenCurrentTime] = useState(0);
  const [hiddenDuration, setHiddenDuration] = useState(
    mixtape.sideB?.track?.duration || 30
  );

  // Live countdown for locked Side B
  useEffect(() => {
    if (!sideBState || sideBState.unlocked) return;

    const targetMs = new Date(sideBState.unlockAt).getTime();
    let unlockedTriggered = false;

    const tick = async () => {
      const current = Date.now();
      setNowMs(current);
      if (current >= targetMs && !unlockedTriggered) {
        unlockedTriggered = true;
        setIsFetchingSideB(true);
        try {
          const res = await fetch(`/api/mixtapes/${mixtape.slug}/side-b`, {
            cache: "no-store",
          });
          if (res.ok) {
            const fresh = (await res.json()) as PublicSideB;
            setSideBState(fresh);
            if (fresh.voiceNoteDuration) {
              setVoiceDuration(fresh.voiceNoteDuration);
            }
            if (fresh.track?.duration) {
              setHiddenDuration(fresh.track.duration);
            }
          }
        } catch {
          // Silently retry on next page load if offline
        } finally {
          setIsFetchingSideB(false);
        }
      }
    };

    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [sideBState, mixtape.slug]);

  const stopSideBAudio = () => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause();
    }
    if (hiddenTrackAudioRef.current) {
      hiddenTrackAudioRef.current.pause();
    }
    setIsVoicePlaying(false);
    setIsHiddenPlaying(false);
  };

  const stopSideAAudio = () => {
    for (const audio of [audioARef.current, audioBRef.current]) {
      if (audio) audio.pause();
    }
    setIsPlaying(false);
  };

  const handleToggleSide = () => {
    if (!sideBState) return;
    if (activeSide === "A") {
      stopSideAAudio();
      setActiveSide("B");
    } else {
      stopSideBAudio();
      setActiveSide("A");
    }
  };

  const toggleVoicePlay = () => {
    const audio = voiceAudioRef.current;
    if (!audio) return;
    if (isVoicePlaying) {
      audio.pause();
    } else {
      stopSideAAudio();
      if (hiddenTrackAudioRef.current) hiddenTrackAudioRef.current.pause();
      setIsHiddenPlaying(false);
      audio.play().catch(() => setIsVoicePlaying(false));
    }
  };

  const toggleHiddenTrackPlay = () => {
    const audio = hiddenTrackAudioRef.current;
    if (!audio) return;
    if (isHiddenPlaying) {
      audio.pause();
    } else {
      stopSideAAudio();
      if (voiceAudioRef.current) voiceAudioRef.current.pause();
      setIsVoicePlaying(false);
      audio.play().catch(() => setIsHiddenPlaying(false));
    }
  };

  const activeTrack = mixtape.tracks[currentIndex] ?? null;
  const hasTracks = mixtape.tracks.length > 0;

  const progress =
    duration > 0
      ? Math.min((currentTime / duration) * 100, 100)
      : 0;

  const accent = `var(--cassette-${mixtape.theme}-accent)`;

  // Estado de guardado
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const raw = localStorage.getItem(SAVED_STORAGE_KEY);
        const parsed: unknown = raw ? JSON.parse(raw) : [];

        const savedList = Array.isArray(parsed)
          ? parsed.filter((item): item is string => typeof item === "string")
          : [];

        setIsSaved(savedList.includes(mixtape.slug));
      } catch {
        setIsSaved(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [mixtape.slug]);

  const toggleSaveMixtape = () => {
    setSaveError(false);

    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];

      const list: string[] = Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];

      const exists = list.includes(mixtape.slug);

      const updated = exists
        ? list.filter((id) => id !== mixtape.slug)
        : [...list, mixtape.slug];

      localStorage.setItem(
        SAVED_STORAGE_KEY,
        JSON.stringify(updated)
      );

      setIsSaved(!exists);
    } catch {
      setSaveError(true);
    }
  };

  const getActiveAudio = () =>
    activeDeck === "A" ? audioARef.current : audioBRef.current;

  const getNextAudio = () =>
    activeDeck === "A" ? audioBRef.current : audioARef.current;

  // Detener ambos decks al desmontar el reproductor (ej. al navegar a otra página)
  useEffect(() => {
    const audioA = audioARef.current;
    const audioB = audioBRef.current;

    return () => {
      for (const audio of [audioA, audioB]) {
        if (!audio) continue;
        audio.pause();
        audio.volume = 1;
        audio.removeAttribute("src");
        audio.load();
      }
    };
  }, []);

  // Carga de la canción seleccionada
  useEffect(() => {
    const audio = getActiveAudio();
    const otherAudio = getNextAudio();

    if (!audio) return;

    if (crossfadingRef.current) {
      crossfadingRef.current = false;
      setCurrentTime(audio.currentTime || 0);
      setDuration(
        Number.isFinite(audio.duration) && audio.duration > 0
          ? audio.duration
          : activeTrack?.duration || 30
      );
      setIsPlaying(!audio.paused);
      setPlaybackError(false);
      return;
    }

    if (otherAudio) {
      otherAudio.pause();
      otherAudio.volume = 1;
    }

    if (!activeTrack) {
      playAfterSourceChangeRef.current = false;

      audio.pause();
      audio.volume = 1;
      audio.removeAttribute("src");
      audio.load();

      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(30);
      setPlaybackError(false);

      return;
    }

    const shouldPlay = playAfterSourceChangeRef.current;
    playAfterSourceChangeRef.current = false;

    audio.pause();
    audio.volume = 1;
    delete audio.dataset.retried;
    audio.src = `/api/tracks/${activeTrack.deezerId}/preview`;
    audio.load();

    setCurrentTime(0);
    setDuration(activeTrack.duration || 30);
    setPlaybackError(false);
    setIsPlaying(false);

    if (shouldPlay) {
      audio.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, activeDeck, activeTrack?.deezerId]);

  const togglePlay = () => {
    const audio = getActiveAudio();

    if (!audio || !activeTrack) return;

    setPlaybackError(false);

    if (isPlaying) {
      audio.pause();
    } else {
      audio.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError(true);
      });
    }
  };

  const handleNext = (endedNaturally = false) => {
    if (!hasTracks) return;

    if (currentIndex < mixtape.tracks.length - 1) {
      // Si se pulsó manualmente, conserva el estado de reproducción.
      // Si terminó la canción, reproduce automáticamente la siguiente.
      playAfterSourceChangeRef.current = endedNaturally || isPlaying;
      setCurrentIndex((prev) => prev + 1);
    } else {
      playAfterSourceChangeRef.current = false;

      setIsPlaying(false);
      setCurrentIndex(0);
      setCurrentTime(0);

      const activeAudio = getActiveAudio();
      if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      }
    }
  };

  const handlePrev = () => {
    if (!hasTracks) return;

    const audio = getActiveAudio();

    if (currentTime > 3 || currentIndex === 0) {
      if (audio) audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    playAfterSourceChangeRef.current = isPlaying;
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = Number(e.target.value);
    const safeTime = Math.max(0, Math.min(newTime, duration));

    setCurrentTime(safeTime);

    const activeAudio = getActiveAudio();
    if (activeAudio) {
      activeAudio.currentTime = safeTime;
    }
  };

  const handleSelectTrack = (index: number) => {
    if (index === currentIndex) {
      const audio = getActiveAudio();

      if (!audio) return;

      audio.currentTime = 0;
      setCurrentTime(0);
      setPlaybackError(false);

      audio.play().catch(() => {
        setIsPlaying(false);
        setPlaybackError(true);
      });

      return;
    }

    playAfterSourceChangeRef.current = true;
    setCurrentIndex(index);
  };

  const handleDeckTimeUpdate = (deck: "A" | "B") => {
    if (deck !== activeDeck) return;
    const currentAudio = getActiveAudio();
    const nextAudio = getNextAudio();
    if (!currentAudio) return;

    setCurrentTime(currentAudio.currentTime);

    if (
      nextAudio &&
      Number.isFinite(currentAudio.duration) &&
      currentAudio.duration > CROSSFADE_SECONDS &&
      currentIndex < mixtape.tracks.length - 1
    ) {
      const timeLeft = currentAudio.duration - currentAudio.currentTime;
      if (timeLeft <= CROSSFADE_SECONDS && timeLeft > 0) {
        if (nextAudio.paused) {
          const nextTrack = mixtape.tracks[currentIndex + 1];
          delete nextAudio.dataset.retried;
          nextAudio.src = `/api/tracks/${nextTrack.deezerId}/preview`;
          nextAudio.volume = 0;
          nextAudio.play().catch(() => {});
        }

        const fadeProgress = Math.min(
          1,
          Math.max(0, 1 - timeLeft / CROSSFADE_SECONDS)
        );
        currentAudio.volume = Math.cos(fadeProgress * 0.5 * Math.PI);
        nextAudio.volume = Math.sin(fadeProgress * 0.5 * Math.PI);
      }
    }
  };

  const handleDeckEnded = (deck: "A" | "B") => {
    if (deck !== activeDeck) return;
    const currentAudio = getActiveAudio();
    const nextAudio = getNextAudio();

    if (
      currentAudio &&
      nextAudio &&
      !nextAudio.paused &&
      currentIndex < mixtape.tracks.length - 1
    ) {
      currentAudio.volume = 1;
      nextAudio.volume = 1;
      crossfadingRef.current = true;
      setIsPlaying(true);
      setActiveDeck(activeDeck === "A" ? "B" : "A");
      setCurrentIndex((prev) => prev + 1);
      return;
    }

    handleNext(true);
  };

  return (
      <main
        className="relative min-h-screen overflow-x-clip bg-(--background) text-(--foreground)"
        style={
          {
            "--accent": accent,
            "--accent-ink": `var(--cassette-${mixtape.theme}-accent-ink)`,
          } as React.CSSProperties
        }
      >
        {(["A", "B"] as const).map((deck) => (
          <audio
            key={deck}
            ref={deck === "A" ? audioARef : audioBRef}
            preload="metadata"
            onError={(e) => {
              if (deck !== activeDeck) return;
              const audio = e.currentTarget;
              if (!audio.dataset.retried && activeTrack) {
                audio.dataset.retried = "true";
                audio.src = `/api/tracks/${activeTrack.deezerId}/preview?t=${Date.now()}`;
                audio.load();
                if (isPlaying) {
                  audio.play().catch(() => {
                    setIsPlaying(false);
                    setPlaybackError(true);
                  });
                }
                return;
              }
              setIsPlaying(false);
              setPlaybackError(true);
            }}
            onTimeUpdate={() => handleDeckTimeUpdate(deck)}
            onLoadedMetadata={(e) => {
              if (deck !== activeDeck) return;
              const audioDuration = e.currentTarget.duration;

              setDuration(
                Number.isFinite(audioDuration) && audioDuration > 0
                  ? audioDuration
                  : activeTrack?.duration || 30
              );
            }}
            onEnded={() => handleDeckEnded(deck)}
            onPause={(e) => {
              if (
                deck === activeDeck &&
                !crossfadingRef.current &&
                !e.currentTarget.ended
              ) {
                setIsPlaying(false);
              }
            }}
            onPlay={() => {
              if (deck === activeDeck) {
                setIsPlaying(true);
                setPlaybackError(false);
              }
            }}
          />
        ))}

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7 lg:px-8">
          {/* HEADER */}
          <AppHeader
            badge="UNA CINTA PARA TI"
            rightSlot={
              <button
                type="button"
                onClick={toggleSaveMixtape}
                aria-label={isSaved ? "Quitar de guardados" : "Guardar mixtape"}
                aria-pressed={isSaved}
                className={`flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all ${
                  isSaved
                    ? "border-(--foreground) bg-(--foreground) text-(--background)"
                    : "border-(--surface-border) bg-(--surface) hover:border-(--foreground)"
                }`}
              >
                <span className="material-symbols-rounded text-[19px]">
                  {isSaved ? "favorite" : "favorite_border"}
                </span>

                <span className="hidden sm:inline">
                  {isSaved ? "Guardada" : "Guardar"}
                </span>
              </button>
            }
          />

          {saveError && (
            <p role="status" className="mb-4 text-right text-xs text-red-500">
              No se pudo guardar esta cinta en este dispositivo.
            </p>
          )}

          {/* INTRO */}
          <section className="animate-editorial-in mb-9 sm:mb-11">
            <h2 className="max-w-3xl font-serif text-3xl font-medium leading-tight tracking-tight sm:text-5xl">
              {mixtape.sender} te dejó{" "}
              <span className="italic" style={{ color: accent }}>
                esta cinta.
              </span>
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-relaxed text-(--foreground)/55">
              Una selección elegida con cariño.
            </p>
          </section>

          {/* DOS COLUMNAS EN ESCRITORIO */}
          <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-2 lg:gap-12">
            {/* COLUMNA IZQUIERDA: CASETE Y REPRODUCTOR */}
            <section
              className="animate-editorial-in flex min-w-0 flex-col items-center lg:sticky lg:top-8"
              style={{ animationDelay: "90ms" }}
            >
              <div className="w-full max-w-[510px]">
                <div className="card-soft relative rounded-2xl p-3 sm:p-5">
                  <div className="flip-scene">
                    <div
                      className={`flip-card ${
                        activeSide === "B" ? "is-flipped" : ""
                      }`}
                    >
                      <div className="flip-face">
                        <Cassette
                          theme={mixtape.theme}
                          title={mixtape.title}
                          recipient={mixtape.recipient}
                          trackCount={mixtape.tracks.length}
                          currentTime={`${formatSeconds(currentTime)} / ${formatSeconds(duration)}`}
                          isPlaying={isPlaying && activeSide === "A"}
                          size="lg"
                          side="A"
                        />
                      </div>

                      {sideBState && (
                        <div className="flip-face flip-face-back">
                          <Cassette
                            theme={mixtape.theme}
                            title={
                              sideBState.unlocked
                                ? "Side B"
                                : "Aún sellado"
                            }
                            recipient={mixtape.recipient}
                            trackCount={
                              (sideBState.hasHiddenTrack ? 1 : 0) +
                              (sideBState.hasVoiceNote ? 1 : 0)
                            }
                            currentTime={
                              sideBState.unlocked
                                ? isVoicePlaying
                                  ? `${formatSeconds(voiceCurrentTime)} / ${formatSeconds(voiceDuration)}`
                                  : isHiddenPlaying
                                    ? `${formatSeconds(hiddenCurrentTime)} / ${formatSeconds(hiddenDuration)}`
                                    : "SIDE B"
                                : "LOCKED"
                            }
                            isPlaying={
                              activeSide === "B" &&
                              (isVoicePlaying || isHiddenPlaying)
                            }
                            size="lg"
                            side="B"
                            locked={!sideBState.unlocked}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {sideBState && (
                    <div className="mt-3 flex justify-center">
                      <button
                        type="button"
                        onClick={handleToggleSide}
                        className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-(--surface-border) bg-(--background)/60 px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-(--foreground)/80 transition-colors hover:border-(--foreground) hover:text-(--foreground)"
                      >
                        <span className="material-symbols-rounded text-[16px]">
                          {activeSide === "A"
                            ? sideBState.unlocked
                              ? "flip_camera_android"
                              : "lock_clock"
                            : "undo"}
                        </span>
                        {activeSide === "A"
                          ? sideBState.unlocked
                            ? "Voltear a Side B"
                            : "Ver Side B (sellado)"
                          : "Volver a Side A"}
                      </button>
                    </div>
                  )}

                  {/* REPRODUCTOR SIDE A / SIDE B */}
                  {activeSide === "A" ? (
                  <div className="mt-4 flex flex-col border-t border-(--surface-border) px-1 pt-4">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold leading-tight">
                          {activeTrack?.title ?? "Sin canciones"}
                        </p>

                        <p className="mt-1 truncate text-xs text-(--foreground)/50">
                          {activeTrack?.artist ?? "—"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={handlePrev}
                          disabled={!hasTracks}
                          aria-label="Canción anterior"
                          className="flex h-9 w-9 items-center justify-center rounded-full text-(--foreground)/60 transition-colors hover:bg-(--background) hover:text-(--foreground) disabled:opacity-30"
                        >
                          <span className="material-symbols-rounded text-[21px]">
                            skip_previous
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={togglePlay}
                          disabled={!hasTracks}
                          aria-label={isPlaying ? "Pausar" : "Reproducir"}
                          className="flex h-10 w-10 items-center justify-center rounded-full bg-(--foreground) text-(--background) transition-transform hover:scale-105 active:scale-95 disabled:opacity-40"
                        >
                          <span className="material-symbols-rounded text-[24px]">
                            {isPlaying ? "pause" : "play_arrow"}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleNext()}
                          disabled={!hasTracks}
                          aria-label="Siguiente canción"
                          className="flex h-9 w-9 items-center justify-center rounded-full text-(--foreground)/60 transition-colors hover:bg-(--background) hover:text-(--foreground) disabled:opacity-30"
                        >
                          <span className="material-symbols-rounded text-[21px]">
                            skip_next
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* PROGRESO */}
                    <div className="mt-3 flex items-center gap-3">
                      <span className="shrink-0 font-mono text-[9px] tabular-nums text-(--foreground)/45">
                        {formatSeconds(currentTime)}
                      </span>

                      <input
                        type="range"
                        min={0}
                        max={duration || 30}
                        step={0.1}
                        value={Math.min(currentTime, duration || 30)}
                        onChange={handleSeek}
                        disabled={!activeTrack}
                        aria-label="Progreso de reproducción"
                        style={{
                          background: `linear-gradient(to right, ${accent} ${progress}%, var(--surface-border) ${progress}%)`,
                        }}
                        className="h-1 flex-1 cursor-pointer appearance-none rounded-full outline-none disabled:cursor-not-allowed
                          [&::-webkit-slider-thumb]:h-3
                          [&::-webkit-slider-thumb]:w-3
                          [&::-webkit-slider-thumb]:appearance-none
                          [&::-webkit-slider-thumb]:rounded-full
                          [&::-webkit-slider-thumb]:border-2
                          [&::-webkit-slider-thumb]:border-(--surface)
                          [&::-webkit-slider-thumb]:bg-(--foreground)
                          [&::-webkit-slider-thumb]:shadow-sm
                          [&::-moz-range-thumb]:h-3
                          [&::-moz-range-thumb]:w-3
                          [&::-moz-range-thumb]:rounded-full
                          [&::-moz-range-thumb]:border-2
                          [&::-moz-range-thumb]:border-(--surface)
                          [&::-moz-range-thumb]:bg-(--foreground)"
                      />

                      <span className="shrink-0 font-mono text-[9px] tabular-nums text-(--foreground)/45">
                        {formatSeconds(duration)}
                      </span>
                    </div>

                    {playbackError && (
                      <p role="status" className="mt-3 text-center text-xs text-red-500">
                        No logramos cargar este fragmento. Prueba con la siguiente
                        canción o abre la lista en YouTube.
                      </p>
                    )}

                    <p className="mt-3 text-center text-[11px] text-(--foreground)/45">
                      Fragmentos de 30s · Escucha las canciones completas en
                      YouTube.
                    </p>
                  </div>
                  ) : sideBState ? (
                    <div className="mt-4 flex flex-col gap-3 border-t border-(--surface-border) px-1 pt-4">
                      {!sideBState.unlocked ? (
                        <div className="rounded-xl border border-dashed border-(--surface-border) bg-(--background)/40 px-4 py-6 text-center">
                          <span className="material-symbols-rounded text-3xl text-(--foreground)/45">
                            lock_clock
                          </span>
                          <p className="mt-2 font-serif text-lg font-bold text-(--foreground)">
                            Side B está sellado
                          </p>
                          <p className="mt-1 text-xs text-(--foreground)/60">
                            Se abrirá el{" "}
                            <span className="font-semibold text-(--foreground)">
                              {formatUnlockDate(
                                sideBState.unlockAt,
                                sideBState.unlockTimezone
                              )}
                            </span>
                          </p>
                          {nowMs !== null && (
                            <p
                              className="mt-4 font-mono text-2xl font-bold tracking-wider tabular-nums"
                              style={{ color: accent }}
                            >
                              {isFetchingSideB
                                ? "Abriendo..."
                                : formatCountdown(sideBState.unlockAt, nowMs)}
                            </p>
                          )}
                          <p className="mt-3 text-[11px] text-(--foreground)/45">
                            Mientras tanto, puedes volver a Side A y disfrutar
                            la cinta.
                          </p>
                        </div>
                      ) : (
                        <>
                          {sideBState.hasVoiceNote && (
                            <div className="rounded-xl border border-(--surface-border) bg-(--background)/50 p-3">
                              <audio
                                ref={voiceAudioRef}
                                src={`/api/mixtapes/${mixtape.slug}/voice-note`}
                                preload="metadata"
                                onLoadedMetadata={(e) => {
                                  const d = e.currentTarget.duration;
                                  if (Number.isFinite(d) && d > 0) {
                                    setVoiceDuration(d);
                                  }
                                }}
                                onTimeUpdate={(e) =>
                                  setVoiceCurrentTime(e.currentTarget.currentTime)
                                }
                                onPlay={() => setIsVoicePlaying(true)}
                                onPause={() => setIsVoicePlaying(false)}
                                onEnded={() => {
                                  setIsVoicePlaying(false);
                                  setVoiceCurrentTime(0);
                                }}
                              />
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={toggleVoicePlay}
                                  aria-label={
                                    isVoicePlaying
                                      ? "Pausar nota de voz"
                                      : "Reproducir nota de voz"
                                  }
                                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--foreground) text-(--background) transition-transform hover:scale-105"
                                >
                                  <span className="material-symbols-rounded text-[22px]">
                                    {isVoicePlaying ? "pause" : "mic"}
                                  </span>
                                </button>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm font-bold text-(--foreground)">
                                    Nota de voz de {mixtape.sender}
                                  </p>
                                  <p className="font-mono text-[10px] tabular-nums text-(--foreground)/55">
                                    {formatSeconds(voiceCurrentTime)} /{" "}
                                    {formatSeconds(voiceDuration)}
                                  </p>
                                </div>
                              </div>
                              <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-(--surface-border)">
                                <div
                                  className="h-full transition-all duration-150"
                                  style={{
                                    width: `${
                                      voiceDuration > 0
                                        ? Math.min(
                                            (voiceCurrentTime / voiceDuration) *
                                              100,
                                            100
                                          )
                                        : 0
                                    }%`,
                                    backgroundColor: accent,
                                  }}
                                />
                              </div>
                            </div>
                          )}

                          {sideBState.track && (
                            <div className="rounded-xl border border-(--surface-border) bg-(--background)/50 p-3">
                              <audio
                                ref={hiddenTrackAudioRef}
                                src={`/api/tracks/${sideBState.track.deezerId}/preview`}
                                preload="metadata"
                                onLoadedMetadata={(e) => {
                                  const d = e.currentTarget.duration;
                                  if (Number.isFinite(d) && d > 0) {
                                    setHiddenDuration(d);
                                  }
                                }}
                                onTimeUpdate={(e) =>
                                  setHiddenCurrentTime(
                                    e.currentTarget.currentTime
                                  )
                                }
                                onPlay={() => setIsHiddenPlaying(true)}
                                onPause={() => setIsHiddenPlaying(false)}
                                onEnded={() => {
                                  setIsHiddenPlaying(false);
                                  setHiddenCurrentTime(0);
                                }}
                              />
                              <div className="flex items-center gap-3">
                                <img
                                  src={sideBState.track.albumCover}
                                  alt={sideBState.track.title}
                                  className="h-11 w-11 shrink-0 rounded-lg object-cover"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="font-mono text-[9px] uppercase tracking-widest text-(--foreground)/50">
                                    Pista oculta
                                  </p>
                                  <p className="truncate text-sm font-bold text-(--foreground)">
                                    {sideBState.track.title}
                                  </p>
                                  <p className="truncate text-xs text-(--foreground)/55">
                                    {sideBState.track.artist}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={toggleHiddenTrackPlay}
                                  aria-label={
                                    isHiddenPlaying
                                      ? "Pausar pista oculta"
                                      : "Reproducir pista oculta"
                                  }
                                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--foreground) text-(--background) transition-transform hover:scale-105"
                                >
                                  <span className="material-symbols-rounded text-[22px]">
                                    {isHiddenPlaying ? "pause" : "play_arrow"}
                                  </span>
                                </button>
                              </div>
                            </div>
                          )}

                          {!sideBState.hasVoiceNote &&
                            !sideBState.track &&
                            !sideBState.hasImage && (
                              <p className="py-3 text-center text-xs text-(--foreground)/60">
                                Side B contiene una posdata secreta en la nota
                                de al lado.
                              </p>
                            )}

                          {!sideBState.hasVoiceNote &&
                            !sideBState.track &&
                            sideBState.hasImage && (
                              <p className="py-3 text-center text-xs text-(--foreground)/60">
                                Side B incluye un recuerdo guardado en la
                                columna de al lado.
                              </p>
                            )}
                        </>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </section>

            {/* COLUMNA DERECHA DEDICATORIA Y TRACKLIST */}
            <section
              className="animate-editorial-in flex min-w-0 flex-col"
              style={{ animationDelay: "180ms" }}
            >
              {/* FOTO SECRETA (SIDE B DESBLOQUEADO) */}
              {activeSide === "B" && sideBState?.unlocked && sideBState.hasImage && (
                <figure className="relative mx-auto mb-8 mt-2 w-full max-w-[340px] rotate-[-1.2deg] border border-[#e5d9c3] bg-[#faf6ee] p-3 pb-5 shadow-[4px_5px_0_rgba(50,40,25,0.12)] transition-transform duration-300 hover:rotate-0">
                  <div
                    aria-hidden="true"
                    className="absolute -top-3 left-1/2 h-6 w-20 -translate-x-1/2 rotate-[2deg] border-x border-white/30 bg-[#d9c79e]/75 shadow-sm"
                  />
                  <div className="overflow-hidden rounded-sm bg-[#e7e1d5]">
                    <img
                      src={`/api/mixtapes/${mixtape.slug}/side-b-image`}
                      alt="Foto secreta del Side B"
                      className="max-h-[320px] w-full object-cover"
                    />
                  </div>
                  <figcaption className="mt-3 text-center font-signature text-sm text-[#5f5546]">
                    Guardado para hoy
                  </figcaption>
                </figure>
              )}

              {/* DEDICATORIA */}
              {activeSide === "B" && sideBState?.unlocked && sideBState.note ? (
                <article
                  className="relative mb-10 mt-2 rotate-[0.4deg] border border-[#d8cfb8] bg-[#f4ebd8] px-7 pb-7 pt-10 text-[#383126] shadow-[4px_5px_0_rgba(50,40,25,0.12)] transition-transform duration-300 hover:rotate-0 sm:px-9 sm:pb-9"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(142, 119, 83, 0.15) 32px)",
                    backgroundPosition: "0 9px",
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="absolute -top-3 left-1/2 flex h-7 -translate-x-1/2 rotate-[1deg] items-center border-x border-white/30 bg-[#cbb68e]/85 px-4 font-mono text-[10px] font-bold uppercase tracking-widest text-[#383126] shadow-sm"
                  >
                    SIDE B · POSDATA
                  </div>
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-5 top-0 border-l border-[#d99d8e]/40 sm:left-7"
                  />
                  <div className="relative pl-3 sm:pl-4">
                    <p className="whitespace-pre-wrap wrap-break-word font-signature text-[23px] leading-[1.8] sm:text-[27px]">
                      {sideBState.note}
                    </p>
                    <div className="mt-8 flex flex-col items-end justify-between gap-4 border-t border-[#b8a98e]/40 pt-4 md:flex-row">
                      <span className="mb-1 font-serif text-sm italic text-[#756b5b]">
                        Con cariño,
                      </span>
                      <span
                        className="max-w-[60%] truncate font-signature text-xl leading-normal sm:text-2xl md:text-right"
                        style={{ color: accent }}
                      >
                        {mixtape.sender}
                      </span>
                    </div>
                  </div>
                </article>
              ) : mixtape.note && (
                <article
                  className="relative mb-10 mt-2 rotate-[-0.4deg] border border-[#e5d9c3] bg-[#fbf4e5] px-7 pb-7 pt-10 text-[#383126] shadow-[4px_5px_0_rgba(50,40,25,0.12)] transition-transform duration-300 hover:rotate-0 sm:px-9 sm:pb-9"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(to bottom, transparent 0px, transparent 31px, rgba(142, 119, 83, 0.15) 32px)",
                    backgroundPosition: "0 9px",
                  }}
                >
                  {/* Cinta adhesiva decorativa */}
                  <div
                    aria-hidden="true"
                    className="absolute -top-3 left-1/2 h-7 w-24 -translate-x-1/2 rotate-[-2deg] border-x border-white/30 bg-[#d9c79e]/75 shadow-sm"
                  />

                  {/* Línea lateral del papel */}
                  <div
                    aria-hidden="true"
                    className="absolute bottom-0 left-5 top-0 border-l border-[#d99d8e]/40 sm:left-7"
                  />

                  <div className="relative pl-3 sm:pl-4">
                    <p className="whitespace-pre-wrap wrap-break-word font-signature text-[23px] leading-[1.8] sm:text-[27px]">
                      {mixtape.note}
                    </p>

                    <div className="mt-8 flex flex-col md:flex-row items-end justify-between gap-4 border-t border-[#b8a98e]/40 pt-4">
                      <span className="font-serif mb-1 text-sm italic text-[#756b5b]">
                        {mixtape.signOff || "Firmado,"}
                      </span>

                      <span
                        className="max-w-[60%] truncate leading-normal md:text-right font-signature text-xl sm:text-2xl"
                        style={{ color: accent }}
                      >
                        {mixtape.sender}
                      </span>
                    </div>
                  </div>
                </article>
              )}

              {/* LISTA DE CANCIONES */}
              <div className="mb-5 flex items-end justify-between border-b border-(--surface-border) pb-4">
                <h3 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                  Canciones en la cinta
                </h3>

                <span className="font-mono text-xs text-(--foreground)/40">
                  {String(mixtape.tracks.length).padStart(2, "0")} canciones
                </span>
              </div>

              {hasTracks ? (
                <div className="flex flex-col">
                  {mixtape.tracks.map((track, idx) => {
                    const isActive = idx === currentIndex;

                    return (
                      <button
                        key={`${track.deezerId}-${idx}`}
                        type="button"
                        onClick={() => handleSelectTrack(idx)}
                        aria-label={`Reproducir ${track.title} de ${track.artist}`}
                        aria-current={isActive ? "true" : undefined}
                        className={`group relative flex w-full items-center gap-3 border-b border-(--surface-border) px-2 py-4 text-left transition-colors ${
                          isActive
                            ? "bg-(--foreground)/[0.045]"
                            : "hover:bg-(--surface)"
                        }`}
                      >
                        <span
                          className={`w-6 shrink-0 text-center font-mono text-[11px] ${
                            isActive
                              ? "font-bold"
                              : "text-(--foreground)/35"
                          }`}
                          style={isActive ? { color: accent } : undefined}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>

                        <div className="relative h-[62px] w-[62px] shrink-0 overflow-hidden rounded-lg border border-(--surface-border) bg-(--background) shadow-[2px_2px_0_var(--shadow-color)]">
                          <img
                            src={track.albumCover}
                            alt={`Portada de ${track.title}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                          />

                          {isActive && (
                            <div
                              className="absolute inset-0 flex items-center justify-center text-white"
                              style={{ backgroundColor: `${accent}BB` }}
                            >
                              <span className="material-symbols-rounded text-2xl">
                                {isPlaying ? "graphic_eq" : "play_arrow"}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p
                            className={`truncate text-sm font-bold ${
                              isActive ? "" : "text-(--foreground)"
                            }`}
                            style={isActive ? { color: accent } : undefined}
                          >
                            {track.title}
                          </p>

                          <p className="mt-1 truncate text-xs text-(--foreground)/50">
                            {track.artist}
                          </p>
                        </div>

                        <span className="shrink-0 font-mono text-[10px] text-(--foreground)/40">
                          {formatSeconds(track.duration)}
                        </span>

                        <span
                          aria-hidden="true"
                          className={`material-symbols-rounded text-xl transition-opacity ${
                            isActive
                              ? "opacity-100"
                              : "opacity-0 group-hover:opacity-60"
                          }`}
                          style={{ color: accent }}
                        >
                          {isActive ? "equalizer" : "play_circle"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="card-brutal rounded-2xl p-8 text-center">
                  <span className="material-symbols-rounded text-4xl text-(--foreground)/30">
                    music_off
                  </span>

                  <p className="mt-3 font-serif text-lg font-bold">
                    Esta cinta está vacía
                  </p>

                  <p className="mt-1 text-xs text-(--foreground)/50">
                    No hay canciones disponibles para reproducir.
                  </p>
                </div>
              )}

              {/* ACCIONES */}
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <a
                  href={`/api/mixtapes/${mixtape.slug}/youtube`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full"
                >
                  <Button
                    type="button"
                    variant="primary"
                    icon="open_in_new"
                    className="w-full"
                  >
                    Abrir lista en YouTube
                  </Button>
                </a>

                <Link href="/" className="w-full">
                  <Button
                    type="button"
                    variant="secondary"
                    icon="reply"
                    className="w-full"
                  >
                    Crear mi propia cinta
                  </Button>
                </Link>
              </div>
            </section>
          </div>

          <AppFooter />
        </div>
      </main>
    );
}
