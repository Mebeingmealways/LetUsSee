import { useCallback, useEffect, useRef, useState } from "react";
import Peer, { type DataConnection } from "peerjs";
import { useIdentityStore } from "@/features/identity/useIdentity";
import type { Nation } from "@/features/theme/nations";

function brokerOpts() {
  const host = import.meta.env.VITE_PEER_HOST;
  if (!host) return {};
  return {
    host,
    port: Number(import.meta.env.VITE_PEER_PORT || "443"),
    path: import.meta.env.VITE_PEER_PATH || "/",
    secure: (import.meta.env.VITE_PEER_SECURE || "true") === "true",
  };
}

export interface PresenceUser {
  sid: string;
  name: string;
  nation: Nation;
  matches: string[]; // hashed match digests
  lat: number;
  lon: number;
  ts: number;
}

type Msg =
  | { t: "announce"; user: PresenceUser }
  | { t: "roster"; users: PresenceUser[] }
  | { t: "leave"; sid: string };

export type PresenceStatus =
  | "idle"
  | "locating"
  | "connecting"
  | "online"
  | "error";

interface UsePresenceRoom {
  status: PresenceStatus;
  myPosition: { lat: number; lon: number } | null;
  myBucket: string | null;
  others: PresenceUser[];
  error: string | null;
  enter: (
    bucket: string,
    position: { lat: number; lon: number },
    matches: string[]
  ) => Promise<void>;
  leave: () => void;
}

function presencePeerId(bucket: string): string {
  return `letussee-presence-${bucket}`;
}

function nowSid() {
  return Math.random().toString(36).slice(2, 10);
}

export function usePresenceRoom(): UsePresenceRoom {
  const [status, setStatus] = useState<PresenceStatus>("idle");
  const [myPosition, setMyPosition] = useState<{ lat: number; lon: number } | null>(null);
  const [myBucket, setMyBucket] = useState<string | null>(null);
  const [others, setOthers] = useState<PresenceUser[]>([]);
  const [error, setError] = useState<string | null>(null);

  const peerRef = useRef<Peer | null>(null);
  const upstreamRef = useRef<DataConnection | null>(null); // when guest: conn to host
  const downstreamsRef = useRef<Map<string, DataConnection>>(new Map()); // when host
  const rosterRef = useRef<Map<string, PresenceUser>>(new Map());
  const meRef = useRef<PresenceUser | null>(null);
  const isHostRef = useRef(false);

  const broadcast = useCallback((msg: Msg, except?: string) => {
    for (const [sid, c] of downstreamsRef.current) {
      if (sid === except) continue;
      try {
        if (c.open) c.send(msg);
      } catch {}
    }
  }, []);

  const updateOthers = useCallback(() => {
    const me = meRef.current;
    setOthers(
      Array.from(rosterRef.current.values()).filter((u) => u.sid !== me?.sid)
    );
  }, []);

  const onPeerData = useCallback(
    (conn: DataConnection, raw: unknown) => {
      if (typeof raw !== "object" || raw === null || !("t" in raw)) return;
      const msg = raw as Msg;
      if (isHostRef.current) {
        switch (msg.t) {
          case "announce": {
            rosterRef.current.set(msg.user.sid, msg.user);
            // Map the connection to this sid so we can relay
            downstreamsRef.current.set(msg.user.sid, conn);
            // Send full roster to the new arrival
            conn.send({
              t: "roster",
              users: Array.from(rosterRef.current.values()),
            } satisfies Msg);
            // Tell everyone else about them
            broadcast({ t: "announce", user: msg.user }, msg.user.sid);
            updateOthers();
            break;
          }
          case "leave": {
            rosterRef.current.delete(msg.sid);
            downstreamsRef.current.delete(msg.sid);
            broadcast({ t: "leave", sid: msg.sid });
            updateOthers();
            break;
          }
        }
      } else {
        switch (msg.t) {
          case "roster":
            rosterRef.current = new Map(msg.users.map((u) => [u.sid, u]));
            updateOthers();
            break;
          case "announce":
            rosterRef.current.set(msg.user.sid, msg.user);
            updateOthers();
            break;
          case "leave":
            rosterRef.current.delete(msg.sid);
            updateOthers();
            break;
        }
      }
    },
    [broadcast, updateOthers]
  );

  const enter = useCallback(
    async (
      bucket: string,
      position: { lat: number; lon: number },
      matches: string[]
    ) => {
      setStatus("connecting");
      setError(null);
      setMyPosition(position);
      setMyBucket(bucket);

      const identity = useIdentityStore.getState().identity;
      const me: PresenceUser = {
        sid: nowSid(),
        name: identity?.name ?? "Anonymous",
        nation: identity?.nation ?? "water",
        matches,
        lat: position.lat,
        lon: position.lon,
        ts: Date.now(),
      };
      meRef.current = me;
      rosterRef.current.set(me.sid, me);

      const targetId = presencePeerId(bucket);

      // Try to join as guest first
      try {
        const peer = new Peer(brokerOpts());
        await new Promise<void>((resolve, reject) => {
          peer.on("open", () => resolve());
          peer.on("error", reject);
          setTimeout(() => reject(new Error("broker-timeout")), 10000);
        });
        const conn = peer.connect(targetId, { reliable: true });
        await new Promise<void>((resolve, reject) => {
          conn.on("open", () => resolve());
          conn.on("error", reject);
          setTimeout(() => reject(new Error("no-host")), 7000);
        });
        // Connected to host
        peerRef.current = peer;
        upstreamRef.current = conn;
        isHostRef.current = false;
        conn.on("data", (d) => onPeerData(conn, d));
        conn.on("close", () => setStatus("idle"));
        // Announce ourselves
        conn.send({ t: "announce", user: me } satisfies Msg);
        setStatus("online");
        return;
      } catch {
        /* No host — become one */
      }

      try {
        const peer = new Peer(targetId, brokerOpts());
        await new Promise<void>((resolve, reject) => {
          peer.on("open", () => resolve());
          peer.on("error", reject);
          setTimeout(() => reject(new Error("claim-timeout")), 10000);
        });
        peerRef.current = peer;
        isHostRef.current = true;

        peer.on("connection", (c) => {
          c.on("open", () => {
            // Don't add to downstreams until we hear an announce (we need sid)
            c.on("data", (d) => onPeerData(c, d));
            c.on("close", () => {
              // Find sid for this conn and notify others
              for (const [sid, conn] of downstreamsRef.current) {
                if (conn === c) {
                  downstreamsRef.current.delete(sid);
                  rosterRef.current.delete(sid);
                  broadcast({ t: "leave", sid });
                  updateOthers();
                  break;
                }
              }
            });
          });
        });

        setStatus("online");
      } catch (e) {
        setError((e as Error).message);
        setStatus("error");
      }
    },
    [broadcast, onPeerData, updateOthers]
  );

  const leave = useCallback(() => {
    const me = meRef.current;
    if (me) {
      try {
        if (isHostRef.current) {
          broadcast({ t: "leave", sid: me.sid });
        } else {
          upstreamRef.current?.send({ t: "leave", sid: me.sid } satisfies Msg);
        }
      } catch {}
    }
    try {
      upstreamRef.current?.close();
    } catch {}
    for (const c of downstreamsRef.current.values()) {
      try {
        c.close();
      } catch {}
    }
    downstreamsRef.current.clear();
    try {
      peerRef.current?.destroy();
    } catch {}
    peerRef.current = null;
    upstreamRef.current = null;
    rosterRef.current.clear();
    setOthers([]);
    setStatus("idle");
  }, [broadcast]);

  useEffect(() => () => leave(), [leave]);

  return {
    status,
    myPosition,
    myBucket,
    others,
    error,
    enter,
    leave,
  };
}
