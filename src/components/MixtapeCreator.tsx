"use client";

import React, { useMemo, useState } from "react";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Cassette, CassetteTheme } from "@/components/Cassette";
import { ShareMixtapeModal } from "@/components/ShareMixtapeModal";
import { SearchTrack, TrackSearchBox } from "@/components/TrackSearchBox";
import {
  RecordedVoiceNote,
  VoiceNoteRecorder,
} from "@/components/VoiceNoteRecorder";
import {
  SelectedSideBImage,
  SideBImagePicker,
} from "@/components/SideBImagePicker";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  COMMON_TIMEZONES,
  detectBrowserTimezone,
  getDefaultUnlockParts,
  zonedDateTimeToIso,
} from "@/lib/timezone";

const THEME_OPTIONS: { id: CassetteTheme; label: string }[] = [
  { id: "orange", label: "Naranja Retro" },
  { id: "smoke", label: "Humo Oscuro" },
  { id: "lilac", label: "Lila Pastel" },
  { id: "walkman", label: "Amarillo Walkman" },
];

const MAX_TRACKS = 4;

export function MixtapeCreator() {
  const [tracks, setTracks] = useState<SearchTrack[]>([]);
  const [title, setTitle] = useState("");
  const [sender, setSender] = useState("");
  const [recipient, setRecipient] = useState("");
  const [note, setNote] = useState("");
  const [signOff, setSignOff] = useState("Firmado,");
  const [website, setWebsite] = useState("");
  const [theme, setTheme] = useState<CassetteTheme>("orange");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);

  // Side B (opcional, desbloqueo exclusivo por fecha + hora + zona horaria)
  const [sideBEnabled, setSideBEnabled] = useState(false);
  const [sideBTimezone, setSideBTimezone] = useState("UTC");
  const [sideBDate, setSideBDate] = useState("");
  const [sideBTime, setSideBTime] = useState("09:00");
  const [sideBNote, setSideBNote] = useState("");
  const [sideBTrack, setSideBTrack] = useState<SearchTrack | null>(null);
  const [sideBVoiceNote, setSideBVoiceNote] =
    useState<RecordedVoiceNote | null>(null);
  const [sideBImage, setSideBImage] = useState<SelectedSideBImage | null>(null);

  const timezoneOptions = useMemo(() => {
    if (COMMON_TIMEZONES.some((tz) => tz.value === sideBTimezone)) {
      return COMMON_TIMEZONES;
    }
    return [
      { value: sideBTimezone, label: `${sideBTimezone} (tu zona horaria)` },
      ...COMMON_TIMEZONES,
    ];
  }, [sideBTimezone]);

  const handleAddTrack = (track: SearchTrack) => {
    if (tracks.length >= MAX_TRACKS) return;
    if (tracks.some((t) => t.id === track.id)) return;
    setTracks((prev) => [...prev, track]);
  };

  const handleRemoveTrack = (index: number) => {
    setTracks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleMoveTrack = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= tracks.length) return;
    setTracks((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (tracks.length === 0) {
      setErrorMsg("Añade al menos 1 canción a tu cinta.");
      return;
    }
    if (!title.trim() || !sender.trim() || !recipient.trim()) {
      setErrorMsg("Completa el título, remitente y destinatario.");
      return;
    }

    let sideBPayload:
      | {
          unlockAt: string;
          unlockTimezone: string;
          note: string;
          track?: {
            deezerId: number;
            title: string;
            artist: string;
            albumCover: string;
            previewUrl: string;
            duration: number;
          };
          voiceNote?: {
            mimeType: string;
            dataBase64: string;
            duration: number;
          };
          image?: {
            mimeType: string;
            dataBase64: string;
          };
        }
      | undefined;

    if (sideBEnabled) {
      if (!sideBNote.trim() && !sideBTrack && !sideBVoiceNote && !sideBImage) {
        setErrorMsg(
          "Añade al menos una nota de voz, una imagen, una posdata o una canción secreta al Side B."
        );
        return;
      }

      const unlockIso = zonedDateTimeToIso(
        sideBDate,
        sideBTime,
        sideBTimezone
      );
      if (!unlockIso) {
        setErrorMsg("Elige una fecha, hora y zona horaria válidas para Side B.");
        return;
      }

      if (new Date(unlockIso).getTime() <= Date.now()) {
        setErrorMsg("La fecha y hora de apertura de Side B deben estar en el futuro.");
        return;
      }

      sideBPayload = {
        unlockAt: unlockIso,
        unlockTimezone: sideBTimezone,
        note: sideBNote.trim(),
        ...(sideBTrack
          ? {
              track: {
                deezerId: sideBTrack.id,
                title: sideBTrack.title,
                artist: sideBTrack.artist,
                albumCover: sideBTrack.albumCover,
                previewUrl: sideBTrack.previewUrl,
                duration: sideBTrack.duration ?? 30,
              },
            }
          : {}),
        ...(sideBVoiceNote
          ? {
              voiceNote: {
                mimeType: sideBVoiceNote.mimeType,
                dataBase64: sideBVoiceNote.dataBase64,
                duration: sideBVoiceNote.duration,
              },
            }
          : {}),
        ...(sideBImage
          ? {
              image: {
                mimeType: sideBImage.mimeType,
                dataBase64: sideBImage.dataBase64,
              },
            }
          : {}),
      };
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/mixtapes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          sender: sender.trim(),
          recipient: recipient.trim(),
          note: note.trim(),
          signOff: signOff.trim() || "Firmado,",
          website,
          theme,
          tracks: tracks.map((t) => ({
            deezerId: t.id,
            title: t.title,
            artist: t.artist,
            albumCover: t.albumCover,
            previewUrl: t.previewUrl,
            duration: t.duration ?? 30,
          })),
          ...(sideBPayload ? { sideB: sideBPayload } : {}),
        }),
      });

      const data = (await res.json()) as { slug?: string; error?: string };
      if (!res.ok || !data.slug) {
        setErrorMsg(data.error || "No se pudo guardar la cinta.");
        return;
      }

      setCreatedSlug(data.slug);
    } catch {
      setErrorMsg("Error de red al guardar la cinta.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      style={
        {
          "--accent": `var(--cassette-${theme}-accent)`,
          "--accent-ink": `var(--cassette-${theme}-accent-ink)`,
        } as React.CSSProperties
      }
    >
      <AppHeader subtitle="CINTAS CORTAS PARA COMPARTIR" centered />

      <p className="mx-auto -mt-4 mb-8 max-w-lg text-center text-sm leading-relaxed text-(--foreground)/65">
        Elige hasta cuatro canciones, escribe una nota breve y comparte un
        casete con enlace único.
      </p>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
        {/* Buscador */}
        <section className="card-editorial rounded-2xl p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-(--foreground)">
              01. Elige hasta cuatro canciones
            </h2>
            <span className="font-mono rounded-full border border-(--surface-border) px-2.5 py-0.5 text-xs font-semibold text-(--foreground)/70">
              {tracks.length}/{MAX_TRACKS}
            </span>
          </div>

          <TrackSearchBox
            selectedTrackIds={tracks.map((t) => t.id)}
            disabled={tracks.length >= MAX_TRACKS}
            onSelectTrack={handleAddTrack}
          />

          <div className="flex flex-col gap-3">
            {Array.from({ length: MAX_TRACKS }).map((_, idx) => {
              const track = tracks[idx];
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 rounded-xl border p-3 transition-colors ${
                    track
                      ? "border-(--surface-border) bg-(--background)/50"
                      : "border-dashed border-(--surface-border) bg-transparent"
                  }`}
                >
                  <span className="font-mono flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-(--surface-border) text-xs font-bold text-(--foreground)/70">
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  {track ? (
                    <>
                      <img
                        src={track.albumCover}
                        alt={track.title}
                        className="h-11 w-11 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-(--foreground)">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-(--foreground)/70">
                          {track.artist}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="icon"
                          icon="arrow_upward"
                          disabled={idx === 0}
                          aria-label={`Subir canción ${idx + 1}`}
                          onClick={() => handleMoveTrack(idx, -1)}
                        />
                        <Button
                          type="button"
                          variant="icon"
                          icon="arrow_downward"
                          disabled={idx === tracks.length - 1}
                          aria-label={`Bajar canción ${idx + 1}`}
                          onClick={() => handleMoveTrack(idx, 1)}
                        />
                        <Button
                          type="button"
                          variant="icon"
                          icon="close"
                          aria-label={`Quitar canción ${idx + 1}`}
                          onClick={() => handleRemoveTrack(idx)}
                        />
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-(--foreground)/50">
                      <span className="material-symbols-rounded text-[18px]">
                        add
                      </span>
                      <span>Añadir canción #{idx + 1}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Formulario  */}
        <section className="card-editorial rounded-2xl p-5 sm:p-6">
          <h2 className="mb-4 font-serif text-xl font-bold text-(--foreground)">
            02. Ponle nombre y dedicatoria
          </h2>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="website-field">Sitio web</label>
              <input
                id="website-field"
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
            <Input
              label="Título de la cinta"
              placeholder="Domingo lluvioso"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="De:"
                placeholder="Mateo"
                value={sender}
                onChange={(e) => setSender(e.target.value)}
                maxLength={80}
                required
              />
              <Input
                label="Para:"
                placeholder="Valeria"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                maxLength={80}
                required
              />
            </div>

            <Textarea
              label="Dedicatoria personal (máx. 280 caracteres)"
              placeholder="Esta canción siempre me recuerda cuando nos quedamos sin batería en el centro..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={280}
              rows={3}
              showCount
              className="font-signature text-lg"
            />

            <Input
              label="Cierre de la nota"
              placeholder="Firmado,"
              value={signOff}
              onChange={(e) => setSignOff(e.target.value)}
              maxLength={40}
            />

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold tracking-wide text-(--foreground)/80">
                Diseño del casete
              </span>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {THEME_OPTIONS.map((opt) => {
                  const selected = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTheme(opt.id)}
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-2 transition-all ${
                        selected
                          ? "border-(--accent) bg-(--accent)/10 ring-1 ring-(--accent)"
                          : "border-(--surface-border) hover:border-(--foreground)/40"
                      }`}
                    >
                      <Cassette
                        theme={opt.id}
                        title={title}
                        recipient={recipient}
                        trackCount={tracks.length}
                        size="sm"
                      />
                      <span className="text-center text-[11px] font-semibold text-(--foreground)">
                        {opt.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-center py-2">
              <Cassette
                theme={theme}
                title={title}
                recipient={recipient}
                trackCount={tracks.length}
                size="lg"
              />
            </div>

            {/* SIDE B OPCIONAL */}
            <div className="rounded-xl border border-(--surface-border) bg-(--background)/35 p-4">
              <button
                type="button"
                onClick={() => {
                  if (!sideBEnabled && !sideBDate) {
                    const detected = detectBrowserTimezone();
                    const defaults = getDefaultUnlockParts(detected);
                    setSideBTimezone(detected);
                    setSideBDate(defaults.date);
                    setSideBTime(defaults.time);
                  }
                  setSideBEnabled((prev) => !prev);
                }}
                aria-expanded={sideBEnabled}
                className="flex w-full cursor-pointer items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-2 font-serif text-base font-bold text-(--foreground)">
                    <span className="material-symbols-rounded text-[19px]">
                      {sideBEnabled ? "lock_clock" : "flip_camera_android"}
                    </span>
                    03. Side B secreto (opcional)
                  </p>
                  <p className="mt-0.5 text-xs text-(--foreground)/60">
                    Una cara trasera que se desbloquea en la fecha y hora que
                    elijas.
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                    sideBEnabled
                      ? "border-(--accent) bg-(--accent) text-(--accent-ink)"
                      : "border-(--surface-border) text-(--foreground)/60"
                  }`}
                >
                  {sideBEnabled ? "Activo" : "Añadir"}
                </span>
              </button>

              {sideBEnabled && (
                <div className="mt-4 flex flex-col gap-4 border-t border-(--surface-border) pt-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      type="date"
                      label="Fecha de apertura"
                      value={sideBDate}
                      onChange={(e) => setSideBDate(e.target.value)}
                      required={sideBEnabled}
                    />
                    <Input
                      type="time"
                      label="Hora de apertura"
                      value={sideBTime}
                      onChange={(e) => setSideBTime(e.target.value)}
                      required={sideBEnabled}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="side-b-timezone"
                      className="text-xs font-semibold tracking-wide text-(--foreground)/80"
                    >
                      Zona horaria
                    </label>
                    <select
                      id="side-b-timezone"
                      value={sideBTimezone}
                      onChange={(e) => setSideBTimezone(e.target.value)}
                      className="h-11 w-full rounded-xl border border-(--surface-border) bg-(--surface) px-3 text-sm text-(--foreground) outline-none transition-colors focus:border-(--foreground)"
                    >
                      {timezoneOptions.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <VoiceNoteRecorder
                    value={sideBVoiceNote}
                    onChange={setSideBVoiceNote}
                  />

                  <SideBImagePicker
                    value={sideBImage}
                    onChange={setSideBImage}
                  />

                  <Textarea
                    label="Posdata secreta (opcional, máx. 280 caracteres)"
                    placeholder="Si estás leyendo esto hoy, solo quería recordarte que..."
                    value={sideBNote}
                    onChange={(e) => setSideBNote(e.target.value)}
                    maxLength={280}
                    rows={3}
                    showCount
                    className="font-signature text-lg"
                  />

                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold tracking-wide text-(--foreground)/80">
                      Canción oculta (opcional)
                    </span>
                    {sideBTrack ? (
                      <div className="flex items-center gap-3 rounded-xl border border-(--surface-border) bg-(--background)/60 p-3">
                        <img
                          src={sideBTrack.albumCover}
                          alt={sideBTrack.title}
                          className="h-11 w-11 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-(--foreground)">
                            {sideBTrack.title}
                          </p>
                          <p className="truncate text-xs text-(--foreground)/65">
                            {sideBTrack.artist}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="icon"
                          icon="close"
                          aria-label="Quitar canción oculta"
                          onClick={() => setSideBTrack(null)}
                        />
                      </div>
                    ) : (
                      <TrackSearchBox
                        selectedTrackIds={tracks.map((t) => t.id)}
                        disabled={false}
                        onSelectTrack={(track) => setSideBTrack(track)}
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-600 dark:text-red-400">
                {errorMsg}
              </p>
            )}

            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
              icon="album"
              className="w-full"
            >
              Grabar cinta
            </Button>
          </form>
        </section>
      </div>

      <ShareMixtapeModal
        slug={createdSlug}
        title={title}
        onClose={() => setCreatedSlug(null)}
      />

      <AppFooter />
    </div>
  );
}
