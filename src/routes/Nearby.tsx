import { useEffect, useMemo, useState } from "react";
import { usePresenceRoom, type PresenceUser } from "@/features/nearby/usePresenceRoom";
import { NearbyMap } from "@/features/nearby/NearbyMap";
import {
  bearingDegrees,
  compassPoint,
  distanceMeters,
  encode,
  PRESENCE_PRECISION,
} from "@/lib/geohash";
import { recentLikes } from "@/features/swipe/useSwipeStore";
import { matchDigest } from "@/lib/crypto";
import { NATION_META } from "@/features/theme/nations";
import { Page } from "@/components/AppShell";

type Stage = "idle" | "asking" | "ready" | "denied" | "error";

function useGeolocation(active: boolean) {
  const [pos, setPos] = useState<{ lat: number; lon: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!active) return;
    if (!("geolocation" in navigator)) {
      setError("Geolocation not supported.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => setPos({ lat: p.coords.latitude, lon: p.coords.longitude }),
      (e) => setError(e.message),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
    );
  }, [active]);
  return { pos, error };
}

export default function Nearby() {
  const [stage, setStage] = useState<Stage>("idle");
  const [selected, setSelected] = useState<PresenceUser | null>(null);
  const presence = usePresenceRoom();
  const { pos, error: geoError } = useGeolocation(
    stage === "asking" || stage === "ready"
  );

  const myDigestsPromise = useMemo(async () => {
    const ids = await recentLikes(24);
    return Promise.all(ids.map((id) => matchDigest(id)));
  }, []);

  useEffect(() => {
    if (stage === "asking" && pos) {
      (async () => {
        try {
          const digests = await myDigestsPromise;
          const bucket = encode(pos.lat, pos.lon, PRESENCE_PRECISION);
          await presence.enter(bucket, pos, digests);
          setStage("ready");
        } catch {
          setStage("error");
        }
      })();
    }
    if (geoError && stage === "asking") setStage("denied");
  }, [stage, pos, geoError, myDigestsPromise, presence]);

  function endDiscovery() {
    presence.leave();
    setStage("idle");
    setSelected(null);
  }

  const myDigestSet = useMemo(async () => {
    const ds = await myDigestsPromise;
    return new Set(ds);
  }, [myDigestsPromise]);

  const [enriched, setEnriched] = useState<
    Array<PresenceUser & { distance: number; bearing: number; overlap: number }>
  >([]);

  useEffect(() => {
    if (!pos || presence.others.length === 0) {
      setEnriched([]);
      return;
    }
    (async () => {
      const mine = await myDigestSet;
      setEnriched(
        presence.others
          .map((u) => {
            const distance = distanceMeters(pos, { lat: u.lat, lon: u.lon });
            const bearing = bearingDegrees(pos, { lat: u.lat, lon: u.lon });
            const overlap = u.matches.filter((m) => mine.has(m)).length;
            return { ...u, distance, bearing, overlap };
          })
          .sort((a, b) => b.overlap - a.overlap || a.distance - b.distance)
      );
    })();
  }, [presence.others, pos, myDigestSet]);

  return (
    <Page size="md">
      <div className="mb-3 flex items-center justify-between">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Nearby · who matched the same films
        </div>
        {stage === "ready" && (
          <button onClick={endDiscovery} className="btn btn-ghost px-3 py-1.5 text-xs">
            Stop
          </button>
        )}
      </div>

      {selected && pos && (
        <div className="mb-4">
          <button
            onClick={() => setSelected(null)}
            className="btn btn-ghost mb-3 px-3 py-2 text-sm"
          >
            ← Back to list
          </button>
          <div className="glass-strong mb-3 rounded-2xl p-4">
            <div className="title text-lg">{selected.name}</div>
            <div className="subtle text-xs">
              {NATION_META[selected.nation].symbol} {selected.nation} ·{" "}
              {selected.matches.length} films matched today
            </div>
          </div>
          <NearbyMap me={pos} them={{ lat: selected.lat, lon: selected.lon }} />
        </div>
      )}

      {!selected && (
        <>
          {stage === "idle" && (
            <div>
              <div className="glass-strong rounded-3xl p-6">
                <div className="title text-2xl">Who's swiping near you?</div>
                <div className="subtle mt-2 text-sm">
                  We use your coarse location (≈ 5 km cell) to find others in
                  the same area. Match digests are hashed — no one learns which
                  films you liked unless you both did.
                </div>
              </div>
              <button
                onClick={() => setStage("asking")}
                className="btn btn-primary mt-4 w-full py-4 text-base"
              >
                Show me people near me
              </button>
            </div>
          )}

          {stage === "asking" && (
            <div className="flex flex-col items-center py-16 text-center">
              <div className="title text-lg">Locating…</div>
              <div className="subtle mt-2 text-sm">
                Allow location in your browser. We only keep a coarse bucket.
              </div>
            </div>
          )}

          {stage === "denied" && (
            <div className="glass rounded-2xl p-5 text-sm">
              <div className="title mb-1">Location blocked</div>
              <div className="subtle">
                Enable location for this site in your browser settings, then try again.
              </div>
              <button onClick={() => setStage("idle")} className="btn btn-primary mt-4 w-full">
                OK
              </button>
            </div>
          )}

          {stage === "error" && (
            <div className="glass rounded-2xl p-5 text-sm">
              <div className="title mb-1">Couldn't join the presence room</div>
              <div className="subtle">{presence.error ?? "Try again in a moment."}</div>
              <button onClick={() => setStage("idle")} className="btn btn-primary mt-4 w-full">
                Back
              </button>
            </div>
          )}

          {stage === "ready" && (
            <div>
              <div className="subtle mb-3 text-center text-xs">
                Bucket {presence.myBucket} · {enriched.length} other
                {enriched.length === 1 ? "" : "s"} here
              </div>
              {enriched.length === 0 && (
                <div className="glass rounded-2xl p-5 text-center text-sm">
                  <div className="subtle">No one else in this bucket yet.</div>
                  <div className="subtle mt-1 text-xs">
                    Keep this tab open — others joining will show up live.
                  </div>
                </div>
              )}
              <div className="space-y-3">
                {enriched.map((u) => (
                  <button
                    key={u.sid}
                    onClick={() => setSelected(u)}
                    className="glass flex w-full items-center justify-between rounded-2xl p-4 text-left transition active:scale-[0.98]"
                  >
                    <div>
                      <div className="title text-base">{u.name}</div>
                      <div className="subtle text-xs">
                        {NATION_META[u.nation].symbol} {u.nation} ·{" "}
                        {u.overlap > 0
                          ? `${u.overlap} film${u.overlap > 1 ? "s" : ""} you both liked today`
                          : "No matches yet"}
                      </div>
                    </div>
                    <div className="text-right text-xs">
                      <div className="title text-base">
                        {u.distance < 1000
                          ? `${Math.round(u.distance)} m`
                          : `${(u.distance / 1000).toFixed(1)} km`}
                      </div>
                      <div className="subtle">{compassPoint(u.bearing)}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </Page>
  );
}
