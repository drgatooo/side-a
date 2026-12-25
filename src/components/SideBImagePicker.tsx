"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/Button";

export interface SelectedSideBImage {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  dataBase64: string;
  previewUrl: string;
  sizeKb: number;
}

interface SideBImagePickerProps {
  value: SelectedSideBImage | null;
  onChange: (image: SelectedSideBImage | null) => void;
}

const MAX_DIMENSION = 640;
const MAX_BYTES = 300 * 1024; // 300 KB

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo cargar la imagen"));
    img.src = src;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("No se pudo leer la imagen"));
        return;
      }
      const commaIndex = reader.result.indexOf(",");
      resolve(
        commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result
      );
    };
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(blob);
  });
}

export function SideBImagePicker({ value, onChange }: SideBImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);

    if (!file.type.startsWith("image/")) {
      setError("Elige un archivo de imagen (JPG, PNG o WebP).");
      return;
    }

    setIsProcessing(true);
    const objectUrl = URL.createObjectURL(file);

    try {
      const img = await loadImageElement(objectUrl);
      const scale = Math.min(
        1,
        MAX_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
      );
      const width = Math.max(1, Math.round(img.naturalWidth * scale));
      const height = Math.max(1, Math.round(img.naturalHeight * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("Canvas no disponible");
      }
      ctx.drawImage(img, 0, 0, width, height);

      // Prefer WebP; fall back to JPEG if needed, reducing quality until <= 300 KB
      let mimeType: "image/webp" | "image/jpeg" = "image/webp";
      let blob = await canvasToBlob(canvas, mimeType, 0.8);

      if (!blob || blob.type !== "image/webp") {
        mimeType = "image/jpeg";
        blob = await canvasToBlob(canvas, mimeType, 0.8);
      }

      const qualities = [0.65, 0.5, 0.35];
      for (const q of qualities) {
        if (!blob || blob.size <= MAX_BYTES) break;
        blob = await canvasToBlob(canvas, mimeType, q);
      }

      if (!blob || blob.size === 0) {
        throw new Error("No se pudo optimizar la imagen");
      }

      if (blob.size > MAX_BYTES) {
        setError("La imagen sigue siendo muy pesada. Prueba con otra foto más simple.");
        return;
      }

      const dataBase64 = await blobToBase64(blob);
      if (value?.previewUrl) {
        URL.revokeObjectURL(value.previewUrl);
      }
      const previewUrl = URL.createObjectURL(blob);

      onChange({
        mimeType,
        dataBase64,
        previewUrl,
        sizeKb: Math.max(1, Math.round(blob.size / 1024)),
      });
    } catch {
      setError("No pudimos procesar esa imagen. Intenta con otra.");
    } finally {
      URL.revokeObjectURL(objectUrl);
      setIsProcessing(false);
    }
  };

  const handleRemove = () => {
    setError(null);
    if (value?.previewUrl) {
      URL.revokeObjectURL(value.previewUrl);
    }
    onChange(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold tracking-wide text-(--foreground)/80">
          Foto secreta (opcional)
        </span>
        <span className="font-mono text-[11px] text-(--foreground)/50">
          {value ? `${value.sizeKb} KB` : "Se ajusta automáticamente"}
        </span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-(--surface-border) bg-(--background)/60 p-3">
          <img
            src={value.previewUrl}
            alt="Vista previa de imagen secreta"
            className="h-14 w-14 shrink-0 rounded-lg border border-(--surface-border) object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-(--foreground)">
              Foto lista
            </p>
            <p className="font-mono text-[11px] text-(--foreground)/55">
              {value.sizeKb} KB · Se mostrará al abrir Side B
            </p>
          </div>
          <Button
            type="button"
            variant="icon"
            icon="delete"
            aria-label="Quitar imagen secreta"
            onClick={handleRemove}
          />
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-(--surface-border) bg-(--background)/30 p-3">
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-(--foreground)/65">
            <span className="material-symbols-rounded text-[20px]">
              add_photo_alternate
            </span>
            <span className="truncate">
              {isProcessing
                ? "Ajustando imagen..."
                : "Una foto pequeña que guarde un recuerdo"}
            </span>
          </div>

          <Button
            type="button"
            variant="secondary"
            icon="upload"
            disabled={isProcessing}
            onClick={() => inputRef.current?.click()}
          >
            Subir
          </Button>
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
