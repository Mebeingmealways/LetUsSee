import type { Movie } from "@/features/catalog/Movie";

const BASE = import.meta.env.VITE_JIKAN_BASE || "https://api.jikan.moe/v4";

interface JikanAnime {
  mal_id: number;
  title: string;
  title_english?: string;
  title_japanese?: string;
  synopsis?: string;
  duration?: string; // "24 min per ep"
  year?: number | null;
  aired?: { from?: string };
  type?: string;
  genres?: { name: string }[];
  themes?: { name: string }[];
  images?: { jpg?: { large_image_url?: string; image_url?: string } };
}

async function jikan<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`Jikan ${path} ${res.status}`);
  return res.json() as Promise<T>;
}

function parseRuntime(duration: string | undefined): number | null {
  if (!duration) return null;
  const m = duration.match(/(\d+)\s*min/);
  return m ? Number(m[1]) : null;
}

function normalize(raw: JikanAnime): Movie {
  const year =
    raw.year ?? (raw.aired?.from ? Number(raw.aired.from.slice(0, 4)) || null : null);
  return {
    id: `mal:${raw.mal_id}`,
    title: raw.title_english || raw.title,
    originalTitle: raw.title_japanese || raw.title,
    year,
    genres: [
      ...(raw.genres?.map((g) => g.name) ?? []),
      ...(raw.themes?.map((t) => t.name) ?? []),
      "Anime",
    ],
    posterUrl: raw.images?.jpg?.large_image_url ?? raw.images?.jpg?.image_url ?? null,
    backdropUrl: null,
    synopsis: raw.synopsis ?? "",
    runtime: parseRuntime(raw.duration),
    source: "jikan",
    language: "ja",
  };
}

/** Top anime movies (type=movie). Jikan rate limit ~3 req/s; cache aggressively. */
export async function animeMovies(page = 1): Promise<Movie[]> {
  const data = await jikan<{ data: JikanAnime[] }>(
    `/top/anime?type=movie&page=${page}`
  );
  return data.data.map(normalize);
}

export async function searchAnime(query: string, page = 1): Promise<Movie[]> {
  if (!query.trim()) return [];
  const data = await jikan<{ data: JikanAnime[] }>(
    `/anime?q=${encodeURIComponent(query)}&type=movie&page=${page}`
  );
  return data.data.map(normalize);
}
