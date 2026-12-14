import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-4xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      <AppHeader centered />

      <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-(--foreground)/50">
          Error 404
        </p>
        <h2 className="mt-3 font-serif text-3xl font-bold tracking-tight text-(--foreground) sm:text-4xl">
          Esta cinta no está en el estante.
        </h2>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-(--foreground)/65">
          El enlace puede estar mal escrito o la cinta ya no existe. Puedes
          volver al inicio y grabar una nueva en un par de minutos.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/">
            <Button type="button" variant="primary" icon="album">
              Grabar una cinta nueva
            </Button>
          </Link>
          <Link href="/guardadas">
            <Button type="button" variant="secondary" icon="bookmarks">
              Ver mis guardadas
            </Button>
          </Link>
        </div>
      </div>

      <AppFooter />
    </main>
  );
}
