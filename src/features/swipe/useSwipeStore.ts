import { db } from "@/lib/db";

export type SwipeAction = "like" | "pass" | "superlike";

export async function recordSwipe(opts: {
  movieId: string;
  action: SwipeAction;
  mode: "solo" | "couple" | "local" | "browse";
  peerId?: string;
}): Promise<void> {
  await db.swipes.add({
    movieId: opts.movieId,
    action: opts.action,
    mode: opts.mode,
    peerId: opts.peerId,
    ts: Date.now(),
  });
}

/** Pull last 24h likes — used by Nearby and Recent Matches views. */
export async function recentLikes(hours = 24): Promise<string[]> {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  const rows = await db.swipes
    .where("ts")
    .above(cutoff)
    .filter((s) => s.action === "like" || s.action === "superlike")
    .toArray();
  return [...new Set(rows.map((r) => r.movieId))];
}
