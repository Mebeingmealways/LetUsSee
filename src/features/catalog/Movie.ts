/**
 * Normalized movie shape used everywhere in the UI.
 *
 * NOTE: rating fields (vote_average, vote_count, popularity) are intentionally
 * NOT included. LetusSEE never shows ratings. Rate from your own soul.
 */
export interface Movie {
  id: string; // "tmdb:603" | "mal:5114"
  title: string;
  originalTitle?: string;
  year: number | null;
  genres: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  synopsis: string;
  runtime: number | null;
  source: "tmdb" | "jikan";
  /** ISO language code, e.g. "en", "ja", "ko", "hi". For display only — no filtering. */
  language?: string;
}

export const POSTER_PLACEHOLDER =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 500 750'%3E%3Crect width='500' height='750' fill='%23111827'/%3E%3Ctext x='50%25' y='50%25' fill='%23ffffff66' font-family='serif' font-size='28' text-anchor='middle' dominant-baseline='middle'%3ELetusSEE%3C/text%3E%3C/svg%3E";
