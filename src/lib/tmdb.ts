import type { Movie } from "@/features/catalog/Movie";

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p";

function authHeaders(): HeadersInit {
  const bearer = import.meta.env.VITE_TMDB_BEARER;
  if (bearer) return { Authorization: `Bearer ${bearer}` };
  return {};
}

function withKey(url: URL): URL {
  // Fallback for the v3 API key flow if no bearer is set.
  if (!import.meta.env.VITE_TMDB_BEARER && import.meta.env.VITE_TMDB_API_KEY) {
    url.searchParams.set("api_key", import.meta.env.VITE_TMDB_API_KEY);
  }
  return url;
}

async function tmdb<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE}${path}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  withKey(url);
  const res = await fetch(url.toString(), { headers: authHeaders() });
  if (!res.ok) {
    throw new Error(`TMDB ${path} ${res.status} ${res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export function tmdbPoster(path: string | null, size: "w185" | "w342" | "w500" | "w780" | "original" = "w500"): string | null {
  if (!path) return null;
  return `${IMG_BASE}/${size}${path}`;
}

export function tmdbBackdrop(path: string | null, size: "w780" | "w1280" | "original" = "w1280"): string | null {
  if (!path) return null;
  return `${IMG_BASE}/${size}${path}`;
}

interface TmdbGenre {
  id: number;
  name: string;
}

interface TmdbMovieRaw {
  id: number;
  title: string;
  original_title?: string;
  release_date?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  genre_ids?: number[];
  genres?: TmdbGenre[];
  runtime?: number;
  original_language?: string;
}

let genreCache: Record<number, string> | null = null;

async function getGenreMap(): Promise<Record<number, string>> {
  if (genreCache) return genreCache;
  const data = await tmdb<{ genres: TmdbGenre[] }>("/genre/movie/list", { language: "en" });
  genreCache = Object.fromEntries(data.genres.map((g) => [g.id, g.name]));
  return genreCache;
}

function normalize(raw: TmdbMovieRaw, genreMap: Record<number, string>): Movie {
  const genreNames =
    raw.genres?.map((g) => g.name) ??
    (raw.genre_ids ?? []).map((id) => genreMap[id]).filter(Boolean);
  return {
    id: `tmdb:${raw.id}`,
    title: raw.title,
    originalTitle: raw.original_title,
    year: raw.release_date ? Number(raw.release_date.slice(0, 4)) || null : null,
    genres: genreNames,
    posterUrl: tmdbPoster(raw.poster_path),
    backdropUrl: tmdbBackdrop(raw.backdrop_path),
    synopsis: raw.overview ?? "",
    runtime: raw.runtime ?? null,
    source: "tmdb",
    language: raw.original_language,
  };
}

/**
 * Discover movies — deliberately no `region` or `with_origin_country` filter.
 * The whole point of LetusSEE is world cinema with no borders.
 */
export async function discover(opts: {
  page?: number;
  genreId?: number;
  sortBy?:
    | "popularity.desc"
    | "primary_release_date.desc"
    | "primary_release_date.asc";
} = {}): Promise<Movie[]> {
  const genreMap = await getGenreMap();
  const data = await tmdb<{ results: TmdbMovieRaw[] }>("/discover/movie", {
    page: opts.page ?? 1,
    with_genres: opts.genreId,
    sort_by: opts.sortBy ?? "popularity.desc",
    include_adult: "false",
    "vote_count.gte": 50, // filter empty data, NOT used for ranking
  });
  return data.results.map((r) => normalize(r, genreMap));
}

export async function searchMulti(query: string, page = 1): Promise<Movie[]> {
  if (!query.trim()) return [];
  const genreMap = await getGenreMap();
  const data = await tmdb<{ results: TmdbMovieRaw[] }>("/search/movie", {
    query,
    page,
    include_adult: "false",
  });
  return data.results.map((r) => normalize(r, genreMap));
}

export async function movieDetail(id: number): Promise<Movie> {
  const genreMap = await getGenreMap();
  const raw = await tmdb<TmdbMovieRaw>(`/movie/${id}`, { language: "en" });
  return normalize(raw, genreMap);
}

/**
 * Curated mixed deck for first-launch: spread across genres so users see
 * action, anime, drama, romance, sci-fi, world cinema all on day one.
 * Calls discover() per bucket in parallel and interleaves results.
 */
export async function mixedDeck(): Promise<Movie[]> {
  const buckets: Array<{ id: number; label: string }> = [
    { id: 28, label: "Action" },
    { id: 16, label: "Animation" },
    { id: 35, label: "Comedy" },
    { id: 18, label: "Drama" },
    { id: 14, label: "Fantasy" },
    { id: 27, label: "Horror" },
    { id: 10749, label: "Romance" },
    { id: 878, label: "Sci-Fi" },
    { id: 53, label: "Thriller" },
    { id: 99, label: "Documentary" },
  ];
  const results = await Promise.all(buckets.map((b) => discover({ genreId: b.id, page: 1 })));
  const interleaved: Movie[] = [];
  const maxLen = Math.max(...results.map((r) => r.length));
  const seen = new Set<string>();
  for (let i = 0; i < maxLen; i++) {
    for (const list of results) {
      const m = list[i];
      if (m && !seen.has(m.id)) {
        seen.add(m.id);
        interleaved.push(m);
      }
    }
  }
  return interleaved;
}

// ─── Extended movie details (cast, crew, backdrops) ───────────────────────────

export interface CastMember {
  name: string;
  character: string;
  profileUrl: string | null;
}

export interface CrewMember {
  name: string;
  job: string;
  profileUrl: string | null;
}

export interface MovieDetailsExtended {
  cast: CastMember[];
  crew: CrewMember[];
  backdrops: string[];
}

export async function fetchMovieExtended(tmdbId: number): Promise<MovieDetailsExtended> {
  const [credits, images] = await Promise.all([
    tmdb<{
      cast: Array<{ name: string; character: string; profile_path: string | null; order: number }>;
      crew: Array<{ name: string; job: string; profile_path: string | null }>;
    }>(`/movie/${tmdbId}/credits`),
    tmdb<{ backdrops: Array<{ file_path: string }> }>(`/movie/${tmdbId}/images`, {
      include_image_language: "en,null",
    }),
  ]);

  const KEEP_JOBS = new Set(["Director", "Writer", "Screenplay", "Story", "Original Music Composer"]);

  return {
    cast: credits.cast
      .sort((a, b) => a.order - b.order)
      .slice(0, 12)
      .map((c) => ({
        name: c.name,
        character: c.character,
        profileUrl: c.profile_path ? `${IMG_BASE}/w185${c.profile_path}` : null,
      })),
    crew: credits.crew
      .filter((c) => KEEP_JOBS.has(c.job))
      .slice(0, 6)
      .map((c) => ({
        name: c.name,
        job: c.job,
        profileUrl: c.profile_path ? `${IMG_BASE}/w185${c.profile_path}` : null,
      })),
    backdrops: (images.backdrops ?? [])
      .slice(0, 8)
      .map((b) => `${IMG_BASE}/w1280${b.file_path}`),
  };
}

export const TMDB_GENRES: Array<{ id: number; label: string }> = [
  { id: 28, label: "Action" },
  { id: 12, label: "Adventure" },
  { id: 16, label: "Animation" },
  { id: 35, label: "Comedy" },
  { id: 80, label: "Crime" },
  { id: 99, label: "Documentary" },
  { id: 18, label: "Drama" },
  { id: 10751, label: "Family" },
  { id: 14, label: "Fantasy" },
  { id: 36, label: "History" },
  { id: 27, label: "Horror" },
  { id: 10402, label: "Music" },
  { id: 9648, label: "Mystery" },
  { id: 10749, label: "Romance" },
  { id: 878, label: "Sci-Fi" },
  { id: 53, label: "Thriller" },
  { id: 10752, label: "War" },
  { id: 37, label: "Western" },
];
