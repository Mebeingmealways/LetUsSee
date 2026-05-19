import { useCallback, useEffect, useRef, useState } from "react";
import { findSoloPartner, type RoomConnection } from "@/lib/peer";
import { mixedDeck } from "@/lib/tmdb";
import { animeMovies } from "@/lib/jikan";
import type { Movie } from "@/features/catalog/Movie";
import { db } from "@/lib/db";
import { useIdentityStore } from "@/features/identity/useIdentity";
import { type CoupleMsg } from "@/features/couple/messages";

export type SoloStatus = "idle" | "searching" | "ready" | "error" | "closed";

export interface ChatMessage {
  from: "me" | "peer";
  text: string;
  ts: number;
}

export interface SoloMatch {
  movie: Movie;
  ts: number;
}

interface UseSoloRoom {
  status: SoloStatus;
  peerName: string | null;
  movies: Movie[];
  matches: SoloMatch[];
  chat: ChatMessage[];
  error: string | null;
  start: () => Promise<void>;
  recordLocalSwipe: (
    movieId: string,
    action: "like" | "pass" | "superlike"
  ) => void;
  sendChat: (text: string) => void;
  leave: () => void;
}

type SoloMsg = CoupleMsg | { t: "chat"; text: string };

function isSoloMsg(m: unknown): m is SoloMsg {
  return (
    typeof m === "object" &&
    m !== null &&
    "t" in m &&
    typeof (m as { t: unknown }).t === "string"
  );
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function useSoloRoom(): UseSoloRoom {
  const [status, setStatus] = useState<SoloStatus>("idle");
  const [peerName, setPeerName] = useState<string | null>(null);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [matches, setMatches] = useState<SoloMatch[]>([]);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const roomRef = useRef<RoomConnection | null>(null);
  const moviesRef = useRef<Movie[]>([]);
  const myLikesRef = useRef<Set<string>>(new Set());
  const peerLikesRef = useRef<Set<string>>(new Set());
  const abortRef = useRef<AbortController | null>(null);

  const handleMatch = useCallback(async (movieId: string, peer: string | null) => {
    const movie = moviesRef.current.find((m) => m.id === movieId);
    if (!movie) return;
    setMatches((prev) =>
      prev.some((m) => m.movie.id === movieId)
        ? prev
        : [{ movie, ts: Date.now() }, ...prev]
    );
    await db.matches.add({
      movieId,
      mode: "solo",
      peerName: peer ?? undefined,
      ts: Date.now(),
    });
  }, []);

  const start = useCallback(async () => {
    if (roomRef.current) return;
    setStatus("searching");
    setError(null);
    setMatches([]);
    setChat([]);
    myLikesRef.current.clear();
    peerLikesRef.current.clear();

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const [room, deck] = await Promise.all([
        findSoloPartner({ signal: ac.signal }),
        (async () => {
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
        })(),
      ]);

      roomRef.current = room;
      const identity = useIdentityStore.getState().identity;

      // Negotiate whose deck wins: simpler — both send their deck, lower-uuid
      // wins. Even simpler for v1: peer with the "smaller" peer id wins.
      const myId = room.peer.id;
      const theirId = room.remoteId;
      const iAmAuthority = myId < theirId;

      if (iAmAuthority) {
        moviesRef.current = deck;
        setMovies(deck);
        room.send({ t: "deck", movies: deck } satisfies SoloMsg);
      }

      room.send({
        t: "hello",
        name: identity?.name ?? "Stranger",
        nation: identity?.nation ?? "water",
      } satisfies SoloMsg);

      room.onMessage((raw) => {
        if (!isSoloMsg(raw)) return;
        switch (raw.t) {
          case "hello":
            setPeerName(raw.name);
            break;
          case "deck":
            if (!iAmAuthority) {
              moviesRef.current = raw.movies;
              setMovies(raw.movies);
            }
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
          case "chat":
            setChat((c) => [
              ...c,
              { from: "peer", text: raw.text, ts: Date.now() },
            ]);
            break;
          case "bye":
            setStatus("closed");
            break;
        }
      });

      room.onClose(() => setStatus("closed"));

      setStatus("ready");
    } catch (e) {
      setError((e as Error).message);
      setStatus("error");
    }
  }, [handleMatch, peerName]);

  const recordLocalSwipe = useCallback(
    (movieId: string, action: "like" | "pass" | "superlike") => {
      const room = roomRef.current;
      if (action === "like" || action === "superlike") {
        myLikesRef.current.add(movieId);
        if (peerLikesRef.current.has(movieId)) {
          handleMatch(movieId, peerName);
          room?.send({ t: "match", movieId } satisfies SoloMsg);
        }
      }
      room?.send({ t: "swipe", movieId, action } satisfies SoloMsg);
    },
    [handleMatch, peerName]
  );

  const sendChat = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const room = roomRef.current;
    setChat((c) => [...c, { from: "me", text: trimmed, ts: Date.now() }]);
    room?.send({ t: "chat", text: trimmed } satisfies SoloMsg);
  }, []);

  const leave = useCallback(() => {
    abortRef.current?.abort();
    const room = roomRef.current;
    if (room) {
      try {
        room.send({ t: "bye" } satisfies SoloMsg);
      } catch {}
      room.close();
      roomRef.current = null;
    }
    setStatus("closed");
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      const room = roomRef.current;
      if (room) {
        try {
          room.send({ t: "bye" } satisfies SoloMsg);
        } catch {}
        room.close();
        roomRef.current = null;
      }
    };
  }, []);

  return {
    status,
    peerName,
    movies,
    matches,
    chat,
    error,
    start,
    recordLocalSwipe,
    sendChat,
    leave,
  };
}
