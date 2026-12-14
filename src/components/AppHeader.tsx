import React from "react";
import Link from "next/link";

interface AppHeaderProps {
  subtitle?: string;
  badge?: string;
  centered?: boolean;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  subtitle,
  badge,
  centered = false,
  rightSlot,
}: AppHeaderProps) {
  if (centered) {
    return (
      <header className="mb-8 flex flex-col items-center text-center">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/logo.png"
            alt="SideA"
            className="h-11 w-11 rounded-lg object-contain sm:h-12 sm:w-12"
          />
          <h1 className="font-serif text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl">
            SideA
          </h1>
        </Link>
        {subtitle && (
          <p className="mt-1 text-xs font-semibold tracking-[0.2em] text-(--foreground)/60 uppercase">
            {subtitle}
          </p>
        )}
      </header>
    );
  }

  return (
    <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-(--surface-border) pb-5">
      <Link href="/" className="flex items-center gap-3">
        <img
          src="/logo.png"
          alt="SideA"
          className="h-11 w-11 rounded-lg object-contain sm:h-12 sm:w-12"
        />
        <div>
          <h1 className="font-serif text-2xl font-bold leading-none text-(--foreground) sm:text-3xl">
            SideA
          </h1>
          {badge && (
            <p className="mt-1.5 font-mono text-[10px] font-medium tracking-[0.22em] text-(--foreground)/55 uppercase">
              {badge}
            </p>
          )}
        </div>
      </Link>
      {rightSlot}
    </header>
  );
}
