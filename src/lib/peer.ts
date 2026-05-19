import Peer, { type DataConnection } from "peerjs";

function brokerOpts() {
  const host = import.meta.env.VITE_PEER_HOST;
  if (!host) return {}; // fall back to PeerJS default cloud broker
  return {
    host,
    port: Number(import.meta.env.VITE_PEER_PORT || "443"),
    path: import.meta.env.VITE_PEER_PATH || "/",
    secure: (import.meta.env.VITE_PEER_SECURE || "true") === "true",
  };
}

/** Short, human-typable, no-ambiguous-chars code. Default 6 chars ≈ 1B space. */
export function shortCode(len = 6): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no I/L/O/0/1
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export function couplePeerId(code: string): string {
  return `letussee-couple-${code.toLowerCase()}`;
}

export function soloPeerId(): string {
  return `letussee-solo-${shortCode(8).toLowerCase()}`;
}

function waitForOpen(peer: Peer): Promise<string> {
  return new Promise((resolve, reject) => {
    if (peer.open) return resolve(peer.id);
    peer.on("open", (id) => resolve(id));
    peer.on("error", (err) => reject(err));
    setTimeout(() => reject(new Error("PeerJS broker timeout")), 20000);
  });
}

export interface RoomConnection {
  peer: Peer;
  conn: DataConnection;
  remoteId: string;
  send: (msg: unknown) => void;
  onMessage: (cb: (msg: unknown) => void) => () => void;
  onClose: (cb: () => void) => () => void;
  close: () => void;
}

function wrap(peer: Peer, conn: DataConnection): RoomConnection {
  const listeners = new Set<(msg: unknown) => void>();
  const closeListeners = new Set<() => void>();

  conn.on("data", (data) => {
    for (const l of listeners) l(data);
  });
  conn.on("close", () => {
    for (const l of closeListeners) l();
  });
  conn.on("error", () => {
    for (const l of closeListeners) l();
  });

  return {
    peer,
    conn,
    remoteId: conn.peer,
    send: (msg) => {
      if (conn.open) conn.send(msg);
    },
    onMessage: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    onClose: (cb) => {
      closeListeners.add(cb);
      return () => closeListeners.delete(cb);
    },
    close: () => {
      try {
        conn.close();
      } catch {}
      try {
        peer.destroy();
      } catch {}
    },
  };
}

/** Become the host of a couple room. Resolves when a guest connects. */
export async function hostRoom(code: string): Promise<RoomConnection> {
  const peer = new Peer(couplePeerId(code), brokerOpts());
  await waitForOpen(peer);
  const conn = await new Promise<DataConnection>((resolve, reject) => {
    peer.on("connection", (c) => {
      c.on("open", () => resolve(c));
      c.on("error", reject);
    });
    peer.on("error", reject);
  });
  return wrap(peer, conn);
}

/** Join an existing couple room. */
export async function joinRoom(code: string): Promise<RoomConnection> {
  const peer = new Peer(brokerOpts());
  await waitForOpen(peer);
  const conn = peer.connect(couplePeerId(code), { reliable: true });
  await new Promise<void>((resolve, reject) => {
    conn.on("open", () => resolve());
    conn.on("error", reject);
    setTimeout(() => reject(new Error("Connection timeout")), 20000);
  });
  return wrap(peer, conn);
}

// ---------------------- Solo queue election ----------------------

const SOLO_QUEUE_ID = "letussee-solo-queue-v1";

function dialAsGuest(targetId: string, timeoutMs = 10000): Promise<RoomConnection> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(brokerOpts());
    const cleanup = (err: Error) => {
      try {
        peer.destroy();
      } catch {}
      reject(err);
    };
    const t = setTimeout(() => cleanup(new Error("dial-timeout")), timeoutMs);

    peer.on("open", () => {
      const conn = peer.connect(targetId, { reliable: true });
      conn.on("open", () => {
        clearTimeout(t);
        resolve(wrap(peer, conn));
      });
      conn.on("error", (err) => {
        clearTimeout(t);
        cleanup(err as Error);
      });
    });
    peer.on("error", (err) => {
      clearTimeout(t);
      cleanup(err as Error);
    });
  });
}

function claimAsHost(id: string, waitMs = 90000): Promise<RoomConnection> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(id, brokerOpts());
    let settled = false;
    const cleanup = (err: Error) => {
      if (settled) return;
      settled = true;
      try {
        peer.destroy();
      } catch {}
      reject(err);
    };
    peer.on("open", () => {
      // Got the queue — wait for a guest
      const t = setTimeout(() => cleanup(new Error("no-one-came")), waitMs);
      peer.on("connection", (c) => {
        c.on("open", () => {
          if (settled) {
            c.close();
            return;
          }
          settled = true;
          clearTimeout(t);
          // Free the queue ID for the next pair while keeping our DC alive.
          try {
            peer.disconnect();
          } catch {}
          resolve(wrap(peer, c));
        });
      });
    });
    peer.on("error", (err) => {
      // unavailable-id, broker error, etc.
      cleanup(err as Error);
    });
  });
}

/**
 * Find a stranger to swipe with. First tries to join the global queue as a
 * guest; if no one is there, claims the queue and waits.
 */
export async function findSoloPartner(opts?: {
  signal?: AbortSignal;
}): Promise<RoomConnection> {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (opts?.signal?.aborted) throw new Error("aborted");
    // Try guest first (someone may already be waiting)
    try {
      return await dialAsGuest(SOLO_QUEUE_ID, 7000);
    } catch {
      /* nobody hosting, try to host */
    }
    if (opts?.signal?.aborted) throw new Error("aborted");
    try {
      return await claimAsHost(SOLO_QUEUE_ID, 90000);
    } catch {
      /* someone else claimed it — backoff and retry */
    }
    await new Promise((r) => setTimeout(r, 1500 + Math.random() * 2000));
  }
  throw new Error("No one swiping right now. Try again in a minute.");
}
