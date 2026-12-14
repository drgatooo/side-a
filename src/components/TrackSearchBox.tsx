"use client";

import React, { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/Input";

export interface SearchTrack {
  id: number;
  title: string;
  artist: string;
  albumCover: string;
  previewUrl: string;
  duration: number;
}

interface TrackSearchBoxProps {
  selectedTrackIds: number[];
  disabled?: boolean;
  onSelectTrack: (track: SearchTrack) => void;
}

export function TrackSearchBox({
  selectedTrackIds,
  disabled = false,
  onSelectTrack,
}: TrackSearchBoxProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchTrack[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [previewingId, setPreviewingId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  const stopPreview = () => {
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    setPreviewingId(null);
  };

  useEffect(() => {
    return () => {
      const audio = previewAudioRef.current;
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
      }
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
        stopPreview();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(false);
      try {
        const res = await fetch(
          `/api/tracks/search?q=${encodeURIComponent(trimmed)}`
        );
        if (!res.ok) {
          throw new Error("Search failed");
        }
        const data = (await res.json()) as { tracks?: SearchTrack[] };
        setResults(data.tracks ?? []);
        setShowDropdown(true);
      } catch {
        setResults([]);
        setSearchError(true);
        setShowDropdown(true);
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [query]);

  const handlePick = (track: SearchTrack) => {
    stopPreview();
    onSelectTrack(track);
    setQuery("");
    setShowDropdown(false);
  };

  const togglePreview = (e: React.MouseEvent, track: SearchTrack) => {
    e.stopPropagation();
    if (!track.previewUrl) return;

    if (previewingId === track.id) {
      stopPreview();
      return;
    }

    if (!previewAudioRef.current) {
      previewAudioRef.current = new Audio();
      previewAudioRef.current.addEventListener("ended", () => {
        setPreviewingId(null);
      });
    }

    const audio = previewAudioRef.current;
    audio.pause();
    audio.src = track.previewUrl;
    audio.play().catch(() => {
      setPreviewingId(null);
    });
    setPreviewingId(track.id);
  };

  return (
    <div ref={containerRef} className="relative mb-5">
      <Input
        icon="search"
        placeholder="Buscar canción, artista o álbum..."
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          if (!val.trim()) {
            setResults([]);
            setShowDropdown(false);
          }
        }}
        onFocus={() => {
          if (results.length > 0) setShowDropdown(true);
        }}
        disabled={disabled}
      />

      {isSearching && (
        <span className="material-symbols-rounded animate-spin absolute right-3 top-2.5 text-[18px] text-(--foreground)/50">
          progress_activity
        </span>
      )}

      {showDropdown && (
        <div className="card-brutal absolute left-0 right-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-xl p-1.5">
          {searchError ? (
            <p className="px-3 py-4 text-center text-sm text-red-500">
              No pudimos buscar canciones en este momento. Intenta de nuevo.
            </p>
          ) : results.length === 0 ? (
            <p className="px-3 py-4 text-center text-sm text-(--foreground)/60">
              No se encontraron canciones.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {results.map((track) => {
                const alreadyAdded = selectedTrackIds.includes(track.id);
                const isPreviewing = previewingId === track.id;
                return (
                  <li key={track.id} className="flex items-center gap-1">
                    {track.previewUrl && (
                      <button
                        type="button"
                        onClick={(e) => togglePreview(e, track)}
                        aria-label={
                          isPreviewing
                            ? `Pausar vista previa de ${track.title}`
                            : `Escuchar vista previa de ${track.title}`
                        }
                        className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-colors ${
                          isPreviewing
                            ? "border-(--accent) bg-(--accent)/10 text-(--accent)"
                            : "border-(--surface-border) text-(--foreground)/60 hover:border-(--foreground)/40 hover:text-(--foreground)"
                        }`}
                      >
                        <span className="material-symbols-rounded text-[18px]">
                          {isPreviewing ? "pause" : "play_arrow"}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={alreadyAdded || disabled}
                      onClick={() => handlePick(track)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-(--foreground)/5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <img
                        src={track.albumCover}
                        alt={track.title}
                        className="h-10 w-10 shrink-0 rounded-md object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-(--foreground)">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-(--foreground)/60">
                          {track.artist}
                        </p>
                      </div>
                      <span className="material-symbols-rounded text-[20px] text-(--accent)">
                        {alreadyAdded ? "check" : "add_circle"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
