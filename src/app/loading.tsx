export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center justify-center px-4 py-12 text-center">
      <div
        aria-hidden="true"
        className="relative flex h-24 w-40 items-center justify-center rounded-xl border border-(--surface-border) bg-(--surface) px-4"
      >
        <div className="flex w-full items-center justify-between rounded-lg border border-(--surface-border) bg-(--background) px-3 py-2">
          {[0, 1].map((reel) => (
            <svg
              key={reel}
              viewBox="0 0 32 32"
              className="animate-reel h-7 w-7 text-(--accent)"
              fill="none"
            >
              <circle
                cx="16"
                cy="16"
                r="13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
              <circle
                cx="16"
                cy="16"
                r="5"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <line
                x1="16"
                y1="5"
                x2="16"
                y2="11"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="16"
                y1="21"
                x2="16"
                y2="27"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="5"
                y1="16"
                x2="11"
                y2="16"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <line
                x1="21"
                y1="16"
                x2="27"
                y2="16"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ))}
        </div>

        <div className="absolute -bottom-px left-1/2 h-2.5 w-20 -translate-x-1/2 rounded-t-md border-x border-t border-(--surface-border) bg-(--background)" />
      </div>

      <p className="mt-5 font-serif text-base italic text-(--foreground)/70">
        Cargando la cinta...
      </p>
    </main>
  );
}
