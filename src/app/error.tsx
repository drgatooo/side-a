"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      <AppHeader centered />

      <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-(--foreground)/50">
          Algo salió mal
        </p>
        <h2 className="mt-3 font-serif text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl">
          La cinta se atascó un momento.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-(--foreground)/65">
          Hubo un problema inesperado al cargar esta página. Puedes intentar de
          nuevo o volver al inicio.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="primary" icon="refresh" onClick={reset}>
            Intentar de nuevo
          </Button>
          <Link href="/">
            <Button type="button" variant="secondary" icon="home">
              Volver al inicio
            </Button>
          </Link>
        </div>
      </div>

      <AppFooter />
    </main>
  );
}
