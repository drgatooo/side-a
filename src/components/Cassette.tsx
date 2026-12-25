"use client";

export type CassetteTheme = "orange" | "smoke" | "lilac" | "walkman";

interface CassetteProps {
  theme: CassetteTheme;
  title: string;
  recipient: string;
  trackCount: number;
  currentTime?: string;
  isPlaying?: boolean;
  size?: "sm" | "lg";
  side?: "A" | "B";
  locked?: boolean;
}

const SHELL_ASSETS: Record<CassetteTheme, string> = {
  orange: "/cassettes/orange.webp",
  smoke: "/cassettes/smoke.webp",
  lilac: "/cassettes/lilac.webp",
  walkman: "/cassettes/walkman.webp",
};

function ReelGear({ isPlaying }: { isPlaying: boolean }) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={`h-full w-full animate-reel ${isPlaying ? "" : "paused-reel"}`}
    >
      <circle
        cx="50"
        cy="50"
        r="44"
        fill="#F4F1EA"
        stroke="#D8D3C8"
        strokeWidth="4"
      />
      <circle cx="50" cy="50" r="24" fill="#1C1B18" />
      {[0, 60, 120, 180, 240, 300].map((deg) => (
        <rect
          key={deg}
          x="46"
          y="22"
          width="8"
          height="12"
          rx="1.5"
          fill="#F4F1EA"
          transform={`rotate(${deg} 50 50)`}
        />
      ))}
    </svg>
  );
}

export function Cassette({
  theme,
  title,
  recipient,
  trackCount,
  currentTime = "00:00",
  isPlaying = false,
  size = "lg",
  side = "A",
  locked = false,
}: CassetteProps) {
  const isSmall = size === "sm";

  return (
    <div
      className={`relative aspect-[526/340] w-full select-none overflow-hidden rounded-xl ${
        isSmall ? "max-w-[140px]" : "max-w-[460px]"
      }`}
    >
      <div
        className="absolute z-0 aspect-square w-[14.5%] -translate-x-1/2 -translate-y-1/2"
        style={{ left: "29%", top: "47.4%" }}
      >
        <ReelGear isPlaying={isPlaying} />
      </div>

      <div
        className="absolute z-0 aspect-square w-[14.5%] -translate-x-1/2 -translate-y-1/2"
        style={{ left: "71%", top: "47.4%" }}
      >
        <ReelGear isPlaying={isPlaying} />
      </div>

      <img
        src={SHELL_ASSETS[theme]}
        alt={`Casete estilo ${theme}`}
        className="pointer-events-none relative z-10 h-full w-full object-contain"
      />
      {!isSmall && (
        <>
          <div
            className="pointer-events-none absolute z-20 flex gap-0 flex-col items-center justify-center px-3 text-center text-[#1C1B18]"
            style={{
              left: "13%",
              right: "13%",
              top: "10%",
              height: "19%",
            }}
          >
            <span className="font-signature w-full truncate text-base font-bold leading-relaxed sm:text-lg">
              {title || "Sin título"}
            </span>
            <p className="font-signature w-full truncate text-xs leading-normal opacity-80 sm:text-xs">
              Para: {recipient || "Ti"}
            </p>
          </div>

          {/* SIDE A / B */}
          <div
            className="pointer-events-none absolute z-20 flex py-2 px-1 -translate-y-1/2 flex-col items-center leading-none text-[#1C1B18]"
            style={{ left: "10%", top: "52%", backgroundColor: `var(--cassette-${theme}-side-bg)`, color: `var(--cassette-${theme}-side-text)` }}
          >
            <span className="font-mono text-[8px] font-bold tracking-widest opacity-75 sm:text-[9px]">
              SIDE
            </span>
            <span className="font-mono text-sm font-black sm:text-lg leading-none">
              {side}
            </span>
          </div>

          {/* TRKS / ESTADO */}
          <div
            className="pointer-events-none absolute z-20 flex py-2 px-1 -translate-y-1/2 flex-col items-center leading-none text-[#1C1B18]"
            style={{ right: "10%", top: "52%", backgroundColor: `var(--cassette-${theme}-side-bg)`, color: `var(--cassette-${theme}-side-text)` }}
          >
            {side === "B" && locked ? (
              <span className="material-symbols-rounded text-[18px] leading-none">
                lock
              </span>
            ) : (
              <>
                <span className="font-mono text-[8px] font-bold tracking-widest opacity-75 sm:text-[9px]">
                  {trackCount === 1 ? "TRACK" : "TRKS"}
                </span>
                <span className="font-mono text-sm font-black sm:text-lg leading-none">
                  {trackCount}
                </span>
              </>
            )}
          </div>

          {/* Tiempo */}
          <div
            className="pointer-events-none absolute z-20 flex -translate-x-1/2 items-center justify-center text-[#1C1B18]"
            style={{ left: "50%", bottom: "28%" }}
          >
            <span className="font-mono text-sm font-semibold tracking-wider opacity-75 sm:text-[10px]">
              {currentTime}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
