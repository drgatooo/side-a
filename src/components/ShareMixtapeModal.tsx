"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

interface ShareMixtapeModalProps {
  slug: string | null;
  title: string;
  onClose: () => void;
}

export function ShareMixtapeModal({
  slug,
  title,
  onClose,
}: ShareMixtapeModalProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined" && slug
      ? `${window.location.origin}/mixtape/${slug}`
      : slug
      ? `/mixtape/${slug}`
      : "";

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleCopyLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: title.trim() || "SideA — Una cinta para ti",
        text: `Te grabé una cinta en SideA ("${title.trim() || "Mi mixtape"}")`,
        url: shareUrl,
      });
    } catch {
      // El usuario canceló o no se pudo compartir
    }
  };

  const whatsappUrl = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Te grabé una cinta en SideA ("${title.trim() || "Mi mixtape"}"): ${shareUrl}`
      )}`
    : "#";

  return (
    <Modal open={Boolean(slug)} onClose={onClose} title="La cinta quedó grabada.">
      <p className="mb-4 text-sm text-(--foreground)/75">
        Comparte este enlace para que puedan escuchar tu mixtape y leer tu
        dedicatoria:
      </p>

      <div className="mb-5 flex items-center gap-2 rounded-xl border border-(--surface-border) bg-(--background) px-3 py-2">
        <span className="truncate font-mono text-xs text-(--foreground)">
          {shareUrl}
        </span>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <Button
          type="button"
          variant="secondary"
          icon={copied ? "check" : "content_copy"}
          onClick={handleCopyLink}
          className="flex-1"
        >
          {copied ? "Copiado" : "Copiar"}
        </Button>

        {canNativeShare && (
          <Button
            type="button"
            variant="secondary"
            icon="ios_share"
            onClick={handleNativeShare}
            className="flex-1"
          >
            Compartir
          </Button>
        )}

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#1C1B18] bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-[#1C1B18] transition-opacity hover:opacity-90"
        >
          <span className="material-symbols-rounded text-[18px]">share</span>
          WhatsApp
        </a>
      </div>

      {slug && (
        <div className="mt-4 border-t border-(--surface-border) pt-4">
          <Link href={`/mixtape/${slug}`} className="block w-full">
            <Button
              type="button"
              variant="primary"
              icon="album"
              className="w-full"
            >
              Ver cinta
            </Button>
          </Link>
        </div>
      )}
    </Modal>
  );
}
