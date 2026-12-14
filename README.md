# SideA

Cintas breves para regalar música sin prisa.

**SideA** es una aplicación web editorial para armar mixtapes digitales de hasta **4 canciones**, escribir una dedicatoria manuscrita, elegir el diseño del casete y compartir un enlace único con alguien más.

---

## Qué hace

- **Límite intencional de 4 canciones:** Busca temas, pre-escucha fragmentos de 30 segundos antes de elegirlos y reordena las pistas a tu gusto.
- **Dedicatoria personalizada:** Añade título, remitente, destinatario, nota personal (máx. 280 caracteres) y un cierre editable (*"Firmado,"* por defecto).
- **4 diseños de casete:** *Naranja Retro*, *Humo Oscuro*, *Lila Pastel* y *Amarillo Walkman*, con acentos dinámicos en la interfaz.
- **Reproductor con crossfade:** Reproducción continua de fragmentos de 30 segundos (vía Deezer) con transición suave de 3 segundos entre pistas y enlace directo para abrir la lista completa en YouTube.
- **Sin cuentas ni rastreo:** Quien recibe la cinta puede guardarla en su navegador (`/guardadas`) sin registrarse.
- **Protección básica anti-bots:** Rate limiting por IP en creación y búsqueda, campo *honeypot* y validación de `Origin` en producción.

---

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Estilos:** Tailwind CSS v4 (`Playfair Display`, `Inter`, `Momo Signature`, `Material Symbols`)
- **Base de datos:** MongoDB
- **Música y enlaces:** Deezer API (búsqueda y previews de 30s) + YouTube Data API v3 (generación de lista en YouTube)
- **Validación:** Zod

---

## Desarrollo local

1. **Instala las dependencias:**
   ```bash
   pnpm install
   ```

2. **Configura las variables de entorno:**
   Copia `.env.example` a `.env` y completa tu conexión a MongoDB:
   ```env
   MONGODB_URI=mongodb+srv://...
   MONGODB_DB=sidea
   YOUTUBE_API_KEY=tu_clave_de_youtube_data_api_v3
   # Opcional: URL de GitHub Issues para enlaces de soporte en /acerca y /privacidad
   NEXT_PUBLIC_GITHUB_REPO_URL=https://github.com/tu-usuario/mixtape_de_bolsillo/issues
   ```

3. **Inicia el servidor de desarrollo:**
   ```bash
   pnpm dev
   ```

4. **Verifica el linter:**
   ```bash
   pnpm lint
   ```

---

## Rutas principales

- `/` — Creador de cintas
- `/mixtape/[slug]` — Reproductor y dedicatoria
- `/guardadas` — Colección local de cintas guardadas en el navegador
- `/acerca` — Sobre el proyecto y cómo funciona
- `/privacidad` — Qué datos se guardan y cómo solicitar la eliminación de una cinta
