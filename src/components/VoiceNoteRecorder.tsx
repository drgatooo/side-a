"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

export interface RecordedVoiceNote {
  mimeType: string;
  dataBase64: string;
  duration: number;
  previewUrl: string;
}

interface VoiceNoteRecorderProps {
  value: RecordedVoiceNote | null;
  maxSeconds?: number;
  onChange: (note: RecordedVoiceNote | null) => void;
}

const MAX_BYTES = 300 * 1024;

function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function formatTimer(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  return `00:${String(clamped).padStart(2, "0")}`;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("No se pudo leer el audio"));
        return;
      }
      const commaIndex = reader.result.indexOf(",");
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error("No se pudo leer el audio"));
    reader.readAsDataURL(blob);
  });
}

export function VoiceNoteRecorder({
  value,
  maxSeconds = 15,
  onChange,
}: VoiceNoteRecorderProps) {
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startedAtRef = useRef<number>(0);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimer();
      stopStream();
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopRecording = () => {
    clearTimer();
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setError(null);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Tu navegador no permite grabar audio directamente.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      streamRef.current = stream;

      const mimeType = pickSupportedMimeType();
      const options: MediaRecorderOptions = mimeType
        ? { mimeType, audioBitsPerSecond: 32000 }
        : { audioBitsPerSecond: 32000 };

      const recorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];
      startedAtRef.current = Date.now();
      setElapsed(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        clearTimer();
        stopStream();
        const duration = Math.min(
          maxSeconds,
          Math.max(0.5, (Date.now() - startedAtRef.current) / 1000)
        );
        const resolvedMime = (recorder.mimeType || mimeType || "audio/webm")
          .split(";")[0]
          .trim()
          .toLowerCase();

        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        if (blob.size === 0) {
          setError("La grabación quedó vacía. Intenta de nuevo.");
          return;
        }
        if (blob.size > MAX_BYTES) {
          setError("El audio pesa demasiado. Prueba grabar unos segundos menos.");
          return;
        }

        try {
          const dataBase64 = await blobToBase64(blob);
          if (value?.previewUrl) {
            URL.revokeObjectURL(value.previewUrl);
          }
          const previewUrl = URL.createObjectURL(blob);
          onChange({
            mimeType: resolvedMime,
            dataBase64,
            duration: Math.round(duration * 10) / 10,
            previewUrl,
          });
        } catch {
          setError("No se pudo procesar la grabación.");
        }
      };

      recorder.start();
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        const seconds = (Date.now() - startedAtRef.current) / 1000;
        setElapsed(Math.min(maxSeconds, seconds));
        if (seconds >= maxSeconds) {
          stopRecording();
        }
      }, 150);
    } catch {
      stopStream();
      setError(
        "No pudimos acceder al micrófono. Revisa los permisos del navegador."
      );
    }
  };

  const handleDiscard = () => {
    setError(null);
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current.currentTime = 0;
    }
    setIsPlayingPreview(false);
    if (value?.previewUrl) {
      URL.revokeObjectURL(value.previewUrl);
    }
    onChange(null);
  };

  const togglePreview = () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (isPlayingPreview) {
      audio.pause();
    } else {
      audio.play().catch(() => setIsPlayingPreview(false));
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-(--foreground)/80">
          Nota de voz (máx. {maxSeconds}s)
        </span>
        <span className="font-mono text-[11px] tabular-nums text-(--foreground)/50">
          {isRecording
            ? `${formatTimer(elapsed)} / ${formatTimer(maxSeconds)}`
            : value
              ? `${formatTimer(value.duration)} grabados`
              : "Opcional"}
        </span>
      </div>

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-(--surface-border) bg-(--background)/60 p-3">
          <audio
            ref={previewAudioRef}
            src={value.previewUrl}
            onPlay={() => setIsPlayingPreview(true)}
            onPause={() => setIsPlayingPreview(false)}
            onEnded={() => setIsPlayingPreview(false)}
          />
          <button
            type="button"
            onClick={togglePreview}
            aria-label={
              isPlayingPreview
                ? "Pausar nota de voz"
                : "Escuchar nota de voz"
            }
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-(--foreground) text-(--background) transition-transform hover:scale-105"
          >
            <span className="material-symbols-rounded text-[20px]">
              {isPlayingPreview ? "pause" : "play_arrow"}
            </span>
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-(--foreground)">
              Nota de voz lista
            </p>
            <p className="font-mono text-[11px] text-(--foreground)/55">
              {formatTimer(value.duration)} · Se incluirá en Side B
            </p>
          </div>
          <Button
            type="button"
            variant="icon"
            icon="delete"
            aria-label="Eliminar nota de voz"
            onClick={handleDiscard}
          />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-(--surface-border) bg-(--background)/30 p-3">
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-(--foreground)/65">
            <span
              className={`material-symbols-rounded text-[20px] ${
                isRecording ? "animate-pulse text-red-500" : ""
              }`}
            >
              {isRecording ? "radio_button_checked" : "mic"}
            </span>
            <span className="truncate">
              {isRecording
                ? "Grabando... habla cerca del micrófono"
                : "Deja un saludo corto o una frase especial"}
            </span>
          </div>

          {isRecording ? (
            <Button
              type="button"
              variant="secondary"
              icon="stop"
              onClick={stopRecording}
            >
              Detener
            </Button>
          ) : (
            <Button
              type="button"
              variant="secondary"
              icon="mic"
              onClick={startRecording}
            >
              Grabar
            </Button>
          )}
        </div>
      )}

      {error && (
        <p role="status" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
