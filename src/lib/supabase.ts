/**
 * Supabase client — frontend only. Uses the anon/public key which respects RLS.
 * The service role key lives only in server-side tooling (migrations, etc.) and
 * must NEVER be imported here.
 *
 * Tables used by this app:
 *   solo_queue     — ephemeral rows, each user's device UUID + genre filter. TTL ~60s via Realtime presence.
 *   couple_rooms   — room codes → host peer ID. TTL via Realtime presence.
 *   nearby_presence — geohash5 + hashed match IDs, 24h TTL.
 *   match_history  — persisted match records (movieId, peerHandle, mode, ts).
 */
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn("[supabase] Missing env vars — Realtime features will be unavailable.");
}

export const supabase = createClient(supabaseUrl ?? "", supabaseAnonKey ?? "", {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

/** Subscribe to a Supabase Realtime presence channel.
 *  Returns an unsubscribe function. */
export function joinChannel(
  channelName: string,
  payload: Record<string, unknown>,
  onSync: (state: Record<string, unknown[]>) => void
): () => void {
  const channel = supabase.channel(channelName);

  channel
    .on("presence", { event: "sync" }, () => {
      onSync(channel.presenceState() as Record<string, unknown[]>);
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track(payload);
      }
    });

  return () => {
    channel.unsubscribe();
  };
}
