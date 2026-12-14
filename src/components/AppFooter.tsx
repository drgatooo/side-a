import React from "react";
import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="mt-16 border-t border-(--surface-border) pt-6">
      <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <p className="font-serif text-sm italic text-(--foreground)/55">
          SideA — Cintas breves para regalar música sin prisa.
        </p>

        <nav
          aria-label="Enlaces del pie de página"
          className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-medium tracking-wide text-(--foreground)/50"
        >
          <Link
            href="/acerca"
            className="transition-colors hover:text-(--foreground)"
          >
            Acerca de
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/guardadas"
            className="transition-colors hover:text-(--foreground)"
          >
            Mis guardadas
          </Link>
          <span aria-hidden="true">·</span>
          <Link
            href="/privacidad"
            className="transition-colors hover:text-(--foreground)"
          >
            Privacidad
          </Link>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-(--foreground)/40">
            © 2026
          </span>
        </nav>
      </div>
    </footer>
  );
}
