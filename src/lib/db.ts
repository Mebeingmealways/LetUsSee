import Dexie, { type Table } from "dexie";
import type { Nation } from "@/features/theme/nations";

export interface IdentityRow {
  id: "self"; // singleton key
  uuid: string;
  name: string;
  age: number;
  nation: Nation;
  handle?: string;
  createdAt: number;
}

export interface MovieRow {
  id: string; // "tmdb:123" | "mal:456"
  title: string;
  year: number | null;
  genres: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  synopsis: string;
  runtime: number | null;
  source: "tmdb" | "jikan";
  cachedAt: number;
}

export interface SwipeRow {
  id?: number;
  movieId: string;
  action: "like" | "pass" | "superlike";
  mode: "solo" | "couple" | "local" | "browse";
  peerId?: string;
  ts: number;
}

export interface MatchRow {
  id?: number;
  movieId: string;
  peerId?: string;
  peerName?: string;
  mode: "solo" | "couple" | "local";
  ts: number;
}

export interface PresenceRow {
  id?: number;
  geohash: string;
  matchDigest: string; // hash(movieId|day)
  ts: number;
}

class LetusSeeDB extends Dexie {
  identity!: Table<IdentityRow, "self">;
  movies!: Table<MovieRow, string>;
  swipes!: Table<SwipeRow, number>;
  matches!: Table<MatchRow, number>;
  presence!: Table<PresenceRow, number>;

  constructor() {
    super("letussee");
    this.version(1).stores({
      identity: "id",
      movies: "id, source, cachedAt",
      swipes: "++id, movieId, action, mode, ts",
      matches: "++id, movieId, mode, ts",
      presence: "++id, geohash, matchDigest, ts",
    });
  }
}

export const db = new LetusSeeDB();

/** Convenience: load the singleton identity (or null on first launch). */
export async function loadIdentity(): Promise<IdentityRow | null> {
  return (await db.identity.get("self")) ?? null;
}

export async function saveIdentity(
  identity: Omit<IdentityRow, "id" | "createdAt"> &
    Partial<Pick<IdentityRow, "createdAt">>
): Promise<IdentityRow> {
  const row: IdentityRow = {
    id: "self",
    createdAt: identity.createdAt ?? Date.now(),
    ...identity,
  };
  await db.identity.put(row);
  return row;
}
