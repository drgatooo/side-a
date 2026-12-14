import type { Metadata } from "next";
import Link from "next/link";
import { AppFooter } from "@/components/AppFooter";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";

export const metadata: Metadata = {
  title: "Privacidad y uso · SideA",
  description:
    "Qué datos guarda SideA, cómo funcionan los enlaces públicos y el almacenamiento local.",
};

const GITHUB_ISSUES_URL =
  process.env.NEXT_PUBLIC_GITHUB_REPO_URL ||
  "https://github.com/drgatooo/side-a/issues";

export default function PrivacidadPage() {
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
            Privacidad y uso
          </p>
          <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            Sin cuentas, sin rastreo.
          </h2>
        </header>

        <section className="space-y-3 text-sm leading-relaxed text-(--foreground)/80">
          <h3 className="font-serif text-xl font-bold text-(--foreground)">
            Qué guardamos cuando grabas una cinta
          </h3>
          <p>
            Al crear una cinta, guardamos en nuestra base de datos únicamente lo
            que escribes y seleccionas: el título de la cinta, el nombre o apodo
            de quien envía y quien recibe, la dedicatoria, el diseño del casete,
            las canciones elegidas y un contador simple de reproducciones.
          </p>
          <p>
            No pedimos registro, correo electrónico ni contraseñas, y no usamos
            cookies de seguimiento ni analíticas invasivas.
          </p>
        </section>

        <section className="space-y-3 border-t border-(--surface-border) pt-6 text-sm leading-relaxed text-(--foreground)/80">
          <h3 className="font-serif text-xl font-bold text-(--foreground)">
            Enlaces públicos
          </h3>
          <p>
            Cada cinta recibe una dirección única. Cualquier persona que tenga
            ese enlace podrá ver la dedicatoria y escuchar las canciones. Por
            favor, no incluyas datos sensibles ni información privada en tus
            notas.
          </p>
        </section>

        <section className="space-y-3 border-t border-(--surface-border) pt-6 text-sm leading-relaxed text-(--foreground)/80">
          <h3 className="font-serif text-xl font-bold text-(--foreground)">
            Cintas guardadas en tu dispositivo
          </h3>
          <p>
            Cuando pulsas el botón <strong>Guardar</strong> en una cinta, el
            identificador de esa cinta se guarda únicamente en el almacenamiento
            local (<code>localStorage</code>) de tu navegador para que puedas
            volver a encontrarla en{" "}
            <Link
              href="/guardadas"
              className="underline underline-offset-4 hover:text-(--foreground)"
            >
              Mis guardadas
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3 border-t border-(--surface-border) pt-6 text-sm leading-relaxed text-(--foreground)/80">
          <h3 className="font-serif text-xl font-bold text-(--foreground)">
            Música de terceros y eliminación de contenido
          </h3>
          <p>
            Los fragmentos de audio de 30 segundos provienen de Deezer y los
            enlaces externos se abren en YouTube. Si necesitas que eliminemos
            una cinta específica, puedes solicitarlo abriendo un aviso en{" "}
            <a
              href={GITHUB_ISSUES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-(--foreground)"
            >
              GitHub Issues
            </a>{" "}
            indicando el enlace de la cinta.
          </p>
        </section>
      </article>

      <AppFooter />
    </main>
  );
}
