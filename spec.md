YouTube tiene un endpoint nativo (`watch_videos`) que recibe una lista de IDs separados por coma y genera automáticamente una **cola de reproducción temporal** con las 4 canciones listas para sonar seguidas:

```text
https://www.youtube.com/watch_videos?video_ids=ID1,ID2,ID3,ID4

```

---

### Comparativa rápida para listas sin login (2026)

| Plataforma | ¿Cola/Playlist por URL sin login? | Soporte de ISRC | Veredicto para SideA |
| --- | --- | --- | --- |
| **YouTube** | **Sí** (`[youtube.com/watch_videos?video_ids=](https://youtube.com/watch_videos?video_ids=)...`) | Indirecto (buscando el ISRC obtienes el `videoId`) | **La mejor opción.** Crea una lista temporal instantánea en web y app móvil sin OAuth. |
| **YouTube Music** | **No directo** (redirige o pide `list=` de una playlist ya existente) | Igual que YouTube | No soporta `watch_videos` de forma fiable en móvil. |
| **Spotify** | **No** (no existe URL para armar una cola de varios tracks sin OAuth) | **Sí** (`search?q=isrc:XXXX&type=track`) | Exige que el destinatario inicie sesión con OAuth y además choca con el límite de usuarios del Modo Desarrollo de Spotify. |

---

### Cómo usar el ISRC de Deezer para armar el link de YouTube ($0)

La API gratuita de Deezer **ya incluye el código ISRC** cuando consultas un track (`[https://api.deezer.com/track/](https://api.deezer.com/track/){deezerId}` devuelve `data.isrc`).

El único cuello de botella es convertir ese `isrc` en un `youtubeVideoId`:

* Si usas la **YouTube Data API v3** oficial (`search.list`), cada búsqueda gasta **100 unidades** de tu cuota diaria gratuita de **10,000 unidades** (es decir, 100 búsquedas al día, o unas 25 mixtapes).
* **Truco para no agotar la cuota:** Resuelve los `youtubeVideoId` **una sola vez** (al guardar la cinta o la primera vez que alguien pulsa *"Abrir en YouTube"*) y **guárdalos dentro del documento en MongoDB**. Así, si 500 personas abren la cinta, gastarás 0 cuota adicional.

---

### Implementación lista para tu proyecto

#### 1. Guarda el `isrc` al buscar en Deezer

En tu endpoint de búsqueda o detalle (`/api/tracks/search`), asegúrate de incluir el campo `isrc` (si usas `/search`, haz un `fetch` a `[https://api.deezer.com/track/$](https://api.deezer.com/track/$){id}` al seleccionar la canción para obtener su `isrc` exacto).

#### 2. Endpoint de redirección inteligente (`app/api/mixtapes/[slug]/youtube/route.ts`)

Cuando el usuario hace clic en el botón **"Escuchar lista en YouTube"** (`href="/api/mixtapes/${slug}/youtube"`), este endpoint busca los IDs de YouTube usando el ISRC, los cachea en MongoDB y redirige directo a la cola de reproducción:

```ts
import { NextResponse } from 'next/server';
import clientPromise from '@/lib/mongodb';

interface StoredTrack {
  deezerId: number;
  title: string;
  artist: string;
  isrc?: string;
  youtubeVideoId?: string;
}

async function resolveYoutubeId(track: StoredTrack): Promise<string | null> {
  if (track.youtubeVideoId) return track.youtubeVideoId;

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) return null;

  // Prioriza búsqueda exacta por ISRC; si no hay ISRC, usa "Artista - Título"
  const query = track.isrc
    ? `"${track.isrc}"`
    : `${track.artist} - ${track.title} audio`;

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('part', 'id');
  url.searchParams.set('type', 'video');
  url.searchParams.set('videoCategoryId', '10'); // Categoría Música
  url.searchParams.set('maxResults', '1');
  url.searchParams.set('q', query);
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString());
  if (!res.ok) return null;

  const data = await res.json();
  return data.items?.[0]?.id?.videoId ?? null;
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const client = await clientPromise;
  const db = client.db('sidea');

  const mixtape = await db.collection('mixtapes').findOne({ slug });
  if (!mixtape) {
    return NextResponse.redirect(new URL('/', process.env.NEXT_PUBLIC_BASE_URL));
  }

  const tracks = mixtape.tracks as StoredTrack[];
  let updated = false;

  const resolvedTracks = await Promise.all(
    tracks.map(async (track) => {
      if (track.youtubeVideoId) return track;
      const videoId = await resolveYoutubeId(track);
      if (videoId) {
        updated = true;
        return { ...track, youtubeVideoId: videoId };
      }
      return track;
    })
  );

  // Cachea los videoIds en MongoDB para no volver a gastar cuota de YouTube
  if (updated) {
    await db
      .collection('mixtapes')
      .updateOne({ slug }, { $set: { tracks: resolvedTracks } });
  }

  const videoIds = resolvedTracks
    .map((t) => t.youtubeVideoId)
    .filter((id): id is string => Boolean(id));

  // Fallback por si se agotó la cuota diaria de YouTube
  if (videoIds.length === 0) {
    const fallbackQuery = encodeURIComponent(
      `${tracks[0].artist} ${tracks[0].title}`
    );
    return NextResponse.redirect(
      `https://www.youtube.com/results?search_query=${fallbackQuery}`
    );
  }

  return NextResponse.redirect(
    `https://www.youtube.com/watch_videos?video_ids=${videoIds.join(',')}`
  );
}

```

#### 3. Botón en tu `MixtapePlayer.tsx`

Solo apunta el enlace externo a esa ruta de tu propia API:

```tsx
<a
  href={`/api/mixtapes/${mixtape.slug}/youtube`}
  target="_blank"
  rel="noopener noreferrer"
  className="flex items-center justify-center gap-2 rounded-xl border border-[#1C1B18] bg-white px-4 py-3 text-sm font-semibold shadow-[4px_4px_0px_#1C1B18] transition-transform hover:-translate-y-0.5"
>
  <span>Abrir lista en YouTube</span>
  <ExternalLink className="h-4 w-4" />
</a>

```

**Nota sobre el ISRC en YouTube:** Algunas distribuidoras suben el código ISRC en los metadatos ocultos o la descripción del video oficial (especialmente los *Topic channels* de YouTube Music), pero en canciones independientes a veces no está indexado en texto. Si quieres máxima precisión, haz la búsqueda con `${track.isrc}` y, si `items` vuelve vacío, haz un segundo intento con `${track.artist} - ${track.title} Official Audio`.
