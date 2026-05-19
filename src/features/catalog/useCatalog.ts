import { useCallback, useEffect, useState } from "react";
import type { Movie } from "./Movie";
import { discover } from "@/lib/tmdb";
import { animeMovies } from "@/lib/jikan";
import { db, type MovieRow } from "@/lib/db";

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Fast genres for first-paint (5 calls instead of 10)
const FAST_GENRES = [
  { id: 28,    label: "Action" },
  { id: 18,    label: "Drama" },
  { id: 878,   label: "Sci-Fi" },
  { id: 10749, label: "Romance" },
  { id: 16,    label: "Animation" },
];
// Supplemental genres fetched after first paint
const EXTRA_GENRES = [
  { id: 35,  label: "Comedy" },
  { id: 14,  label: "Fantasy" },
  { id: 27,  label: "Horror" },
  { id: 53,  label: "Thriller" },
  { id: 99,  label: "Documentary" },
];

function toRow(m: Movie): MovieRow {
  return {
    id: m.id, title: m.title, year: m.year,
    genres: m.genres, posterUrl: m.posterUrl, backdropUrl: m.backdropUrl,
    synopsis: m.synopsis, runtime: m.runtime, source: m.source,
    cachedAt: Date.now(),
  };
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function interleave(buckets: Movie[][]): Movie[] {
  const out: Movie[] = [];
  const seen = new Set<string>();
  const max = Math.max(...buckets.map((b) => b.length));
  for (let i = 0; i < max; i++) {
    for (const list of buckets) {
      const m = list[i];
      if (m && !seen.has(m.id)) { seen.add(m.id); out.push(m); }
    }
  }
  return out;
}

async function persist(movies: Movie[]): Promise<void> {
  await db.movies.bulkPut(movies.map(toRow));
}

async function loadCached(limit = 200): Promise<Movie[]> {
  const cutoff = Date.now() - CACHE_TTL_MS;
  const rows = await db.movies.where("cachedAt").above(cutoff).limit(limit).toArray();
  return rows.map((r) => ({
    id: r.id, title: r.title, year: r.year,
    genres: r.genres, posterUrl: r.posterUrl, backdropUrl: r.backdropUrl,
    synopsis: r.synopsis, runtime: r.runtime, source: r.source,
  }));
}

/**
 * Loads a mixed deck of world cinema + anime.
 * Strategy:
 *  1. Return cached data immediately (instant if any cache exists)
 *  2. Fetch 5 fast genres + anime in parallel for first-paint (~400ms)
 *  3. Fetch 5 more genres in background, prepend to deck (no spinner)
 */
export function useMixedDeck() {
  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFresh = useCallback(async () => {
    setError(null);
    try {
      // Phase 1: fast genres + anime (first paint target ~400ms)
      const [fastBuckets, anime] = await Promise.all([
        Promise.all(FAST_GENRES.map((g) => discover({ genreId: g.id }))),
        animeMovies(1).catch(() => [] as Movie[]),
      ]);

      // Interleave ~3 TMDB per 1 anime
      const fastMovies = interleave(fastBuckets);
      const phase1: Movie[] = [];
      let ti = 0, ai = 0;
      while (ti < fastMovies.length || ai < anime.length) {
        for (let k = 0; k < 3 && ti < fastMovies.length; k++) phase1.push(fastMovies[ti++]);
        if (ai < anime.length) phase1.push(anime[ai++]);
      }
      const phase1Shuffled = shuffle(phase1);
      await persist(phase1Shuffled);
      setMovies(phase1Shuffled);
      setLoading(false);

      // Phase 2: extra genres silently in background
      const extraBuckets = await Promise.all(EXTRA_GENRES.map((g) => discover({ genreId: g.id })));
      const extraMovies = shuffle(interleave(extraBuckets));
      const combined = shuffle([...phase1Shuffled, ...extraMovies]);
      await persist(combined);
      setMovies(combined);
    } catch (e) {
      setError((e as Error).message);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Instant path: show cached movies while network loads
      const cached = await loadCached();
      if (!cancelled && cached.length > 0) {
        setMovies(shuffle(cached));
        setLoading(false);
      }
      if (!cancelled) await fetchFresh();
    })();
    return () => { cancelled = true; };
  }, [fetchFresh]);

  return { movies, loading, error, refresh: fetchFresh };
}
