import type { Metadata } from "next";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Acerca de · SideA",
  description:
    "Por qué existe SideA y cómo funciona esta herramienta para regalar cintas breves.",
};

const GITHUB_ISSUES_URL =
  process.env.NEXT_PUBLIC_GITHUB_REPO_URL ||
  "https://github.com/drgatooo/side-a/issues";

export default function AcercaPage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      <AppHeader
        rightSlot={
          <Link href="/">
            <Button type="button" variant="secondary" icon="album">
              Grabar cinta
            </Button>
          </Link>
        }
      />

      <article className="flex-1 space-y-8 py-4 text-(--foreground)">
        <header className="border-b border-(--surface-border) pb-6">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-(--foreground)/50">
            Acerca de SideA
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Por qué cuatro canciones bastan.
          </h2>
        </header>

        <section className="space-y-4 text-base leading-relaxed text-(--foreground)/80">
          <p>
            SideA es un proyecto pequeño e independiente con una idea sencilla:
            recuperar el gesto de grabar una cinta para alguien más, sin
            algoritmos ni listas interminables de cincuenta temas que nadie
            termina de oír.
          </p>
          <p>
            Aquí el límite es intencional. Cuatro canciones obligan a pensar qué
            quieres que suene primero, qué dejas para el cierre y qué vale la
            pena decir en una nota corta.
          </p>
        </section>

        <section className="space-y-3 border-t border-(--surface-border) pt-6">
          <h3 className="font-serif text-xl font-bold">Cómo funciona</h3>
          <p className="text-sm leading-relaxed text-(--foreground)/75">
            Buscas los temas, escribes una dedicatoria y eliges la carcasa del
            casete. Al grabarla, obtienes un enlace único. Quien lo abra podrá
            escuchar fragmentos de 30 segundos directamente en el reproductor
            (con transición suave entre pistas) o abrir la lista completa en
            YouTube si quiere seguir escuchando.
          </p>
        </section>

        <section className="space-y-3 border-t border-(--surface-border) pt-6">
          <h3 className="font-serif text-xl font-bold">
            Soporte y código abierto
          </h3>
          <p className="text-sm leading-relaxed text-(--foreground)/75">
            No necesitas crear una cuenta ni dejar tu correo. Si encuentras un
            error, tienes una sugerencia o necesitas pedir que se elimine una
            cinta, puedes abrir un reporte en{" "}
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-(--foreground)"
            >
              GitHub Issues
            </a>
            .
          </p>
        </section>
      </article>

      <AppFooter />
    </main>
  );
}
