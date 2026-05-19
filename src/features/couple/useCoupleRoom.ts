import { useCallback, useEffect, useRef, useState } from "react";
import {
  hostRoom,
  joinRoom,
  shortCode,
  type RoomConnection,
} from "@/lib/peer";
import { mixedDeck } from "@/lib/tmdb";
import { animeMovies } from "@/lib/jikan";
import type { Movie } from "@/features/catalog/Movie";
import { db } from "@/lib/db";
import { useIdentityStore } from "@/features/identity/useIdentity";
import { isCoupleMsg, type CoupleMsg } from "./messages";

export type RoomRole = "host" | "guest";
export type RoomMode = "couple" | "local";
export type RoomStatus =
  | "idle"
  | "waiting" // host waiting for guest
  | "connecting" // guest dialing
  | "ready"
  | "error"
  | "closed";

export interface CoupleMatch {
  movie: Movie;
  ts: number;
}

interface UseCoupleRoom {
  role: RoomRole | null;
  status: RoomStatus;
  code: string | null;
  peerName: string | null;
  movies: Movie[];
  matches: CoupleMatch[];
  error: string | null;
  startHost: () => Promise<void>;
  joinAsGuest: (code: string) => Promise<void>;
  recordLocalSwipe: (
    movieId: string,
    action: "like" | "pass" | "superlike"
  ) => void;
  leave: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useCoupleRoom(mode: RoomMode = "couple"): UseCoupleRoom {
  const [role, setRole] = useState<RoomRole | null>(null);
  const [status, setStatus] = useState<RoomStatus>("idle");
  const [code, setCode] = useState<string | null>(null);
  const [peerName, setPeerName] = useState<string | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [matches, setMatches] = useState<CoupleMatch[]>([]);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<RoomConnection | null>(null);
  const moviesRef = useRef<Movie[]>([]);
  const myLikesRef = useRef<Set<string>>(new Set());
  const peerLikesRef = useRef<Set<string>>(new Set());

  const handleMatch = useCallback(
    async (movieId: string, peer: string | null) => {
      const movie = moviesRef.current.find((m) => m.id === movieId);
      if (!movie) return;
      // Dedupe: don't double-fire
      if (matches.some((m) => m.movie.id === movieId)) return;
      const next: CoupleMatch = { movie, ts: Date.now() };
      setMatches((prev) =>
        prev.some((m) => m.movie.id === movieId) ? prev : [next, ...prev]
      );
      await db.matches.add({
        movieId,
        mode,
        peerName: peer ?? undefined,
        ts: next.ts,
      });
    },
    [matches, mode]
  );

  const wireRoom = useCallback(
    (room: RoomConnection) => {
      const identity = useIdentityStore.getState().identity;
      // Send hello immediately
      room.send({
        t: "hello",
        name: identity?.name ?? "Friend",
        nation: identity?.nation ?? "water",
      } satisfies CoupleMsg);

      room.onMessage((raw) => {
        if (!isCoupleMsg(raw)) return;
        switch (raw.t) {
          case "hello":
            setPeerName(raw.name);
            break;
          case "deck":
            moviesRef.current = raw.movies;
            setMovies(raw.movies);
            setStatus("ready");
            break;
          case "swipe":
            if (raw.action === "like" || raw.action === "superlike") {
              peerLikesRef.current.add(raw.movieId);
              if (myLikesRef.current.has(raw.movieId)) {
                handleMatch(raw.movieId, peerName);
                room.send({ t: "match", movieId: raw.movieId });
              }
            }
            break;
          case "match":
            handleMatch(raw.movieId, peerName);
            break;
          case "bye":
            setStatus("closed");
            break;
        }
      });

      room.onClose(() => {
        setStatus("closed");
      });
    },
    [handleMatch, peerName]
  );

  const startHost = useCallback(async () => {
    if (roomRef.current) return;
    setRole("host");
    setStatus("waiting");
    setError(null);

    const newCode = shortCode(6);
    setCode(newCode);

    try {
      // Kick off catalog fetch in parallel with broker handshake
      const deckPromise = (async () => {
        const [tmdbMovies, anime] = await Promise.all([
          mixedDeck(),
          animeMovies(1).catch(() => [] as Movie[]),
        ]);
        const out: Movie[] = [];
        let ti = 0;
        let ai = 0;
        while (ti < tmdbMovies.length || ai < anime.length) {
          for (let k = 0; k < 3 && ti < tmdbMovies.length; k++)
            out.push(tmdbMovies[ti++]);
          if (ai < anime.length) out.push(anime[ai++]);
        }
        return shuffle(out);
      })();

      const room = await hostRoom(newCode);
      roomRef.current = room;
      wireRoom(room);

      const deck = await deckPromise;
      moviesRef.current = deck;
      setMovies(deck);
      room.send({ t: "deck", movies: deck } satisfies CoupleMsg);
      setStatus("ready");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }, [wireRoom]);

  const joinAsGuest = useCallback(
    async (joinCode: string) => {
      if (roomRef.current) return;
      const cleaned = joinCode.trim().toUpperCase();
      if (!cleaned) return;
      setRole("guest");
      setStatus("connecting");
      setError(null);
      setCode(cleaned);
      try {
        const room = await joinRoom(cleaned);
        roomRef.current = room;
        wireRoom(room);
        // Guest waits for the host to send the deck
      } catch (e) {
        setError((e as Error).message);
        setStatus("error");
      }
    },
    [wireRoom]
  );

  const recordLocalSwipe = useCallback(
    (movieId: string, action: "like" | "pass" | "superlike") => {
      const room = roomRef.current;
      if (action === "like" || action === "superlike") {
        myLikesRef.current.add(movieId);
        if (peerLikesRef.current.has(movieId)) {
          handleMatch(movieId, peerName);
          room?.send({ t: "match", movieId } satisfies CoupleMsg);
        }
      }
      room?.send({ t: "swipe", movieId, action } satisfies CoupleMsg);
    },
    [handleMatch, peerName]
  );

  const leave = useCallback(() => {
    const room = roomRef.current;
    if (room) {
      try {
        room.send({ t: "bye" } satisfies CoupleMsg);
      } catch {}
      room.close();
      roomRef.current = null;
    }
    setStatus("closed");
  }, []);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      const room = roomRef.current;
      if (room) {
        try {
          room.send({ t: "bye" } satisfies CoupleMsg);
        } catch {}
        room.close();
        roomRef.current = null;
      }
    };
  }, []);

  return {
    role,
    status,
    code,
    peerName,
    movies,
    matches,
    error,
    startHost,
    joinAsGuest,
    recordLocalSwipe,
    leave,
  };
}
