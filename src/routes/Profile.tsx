import { useState } from "react";
import { Link } from "react-router-dom";
import { useNation } from "@/features/theme/useNation";
import { NATION_META, NATIONS, type Nation } from "@/features/theme/nations";
import { useIdentity } from "@/features/identity/useIdentity";
import { db } from "@/lib/db";
import { InstallHint } from "@/components/InstallHint";
import { Page } from "@/components/AppShell";

export default function Profile() {
  const { nation, setNation } = useNation();
  const { identity, complete } = useIdentity();
  const [confirmReset, setConfirmReset] = useState(false);

  async function pickNation(n: Nation) {
    setNation(n);
    if (identity) {
      await complete({
        name: identity.name,
        age: identity.age,
        nation: n,
        handle: identity.handle,
      });
    }
  }

  async function resetEverything() {
    await db.delete();
    location.reload();
  }

  return (
    <Page size="md">
      <div className="mb-4">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Profile
        </div>
      </div>

      <div className="glass-strong rounded-3xl p-5">
        <div className="title text-2xl">{identity?.name ?? "Anonymous"}</div>
        <div className="subtle text-sm">
          {identity?.age != null ? `${identity.age} · ` : ""}
          {NATION_META[nation].name} · {identity?.handle ? `@${identity.handle}` : "no handle"}
        </div>
        <div className="subtle mt-2 break-all text-xs">
          id: {identity?.uuid.slice(0, 8)}…
        </div>
      </div>

      <div className="mt-6">
        <div className="title mb-2 text-sm uppercase tracking-[0.2em] text-white/60">
          Nation
        </div>
        <div className="grid grid-cols-4 gap-2">
          {NATIONS.map((n) => {
            const m = NATION_META[n];
            const selected = n === nation;
            return (
              <button
                key={n}
                onClick={() => pickNation(n)}
                className={`aspect-square rounded-2xl p-3 text-center transition ${
                  selected ? "ring-2 ring-white/70 scale-[1.04]" : "hover:scale-[1.02]"
                }`}
                style={{
                  background: `linear-gradient(135deg, ${m.primary}40, ${m.deep}66)`,
                  boxShadow: selected
                    ? `0 8px 30px ${m.primary}66`
                    : "0 6px 20px rgba(0,0,0,0.35)",
                }}
              >
                <div className="text-xl">{m.symbol}</div>
                <div className="title mt-1 text-xs">{m.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      <InstallHint />

      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <Link to="/matches" className="btn btn-ghost py-3 text-sm">
          View matches
        </Link>
        <Link to="/nearby" className="btn btn-ghost py-3 text-sm">
          Who's near me?
        </Link>
      </div>

      <div className="mt-10">
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="btn btn-ghost w-full py-3 text-sm text-rose-300"
          >
            Reset everything
          </button>
        ) : (
          <div className="glass rounded-2xl p-4 text-sm">
            <div className="title mb-1">Wipe profile and all swipes?</div>
            <div className="subtle mb-3 text-xs">Cannot be undone. Onboarding will start fresh.</div>
            <div className="flex gap-3">
              <button onClick={() => setConfirmReset(false)} className="btn btn-ghost flex-1">
                Cancel
              </button>
              <button onClick={resetEverything} className="btn btn-primary flex-1">
                Wipe
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="subtle mt-10 text-center text-xs">
        LetusSEE · free & open-source
      </div>
    </Page>
  );
}
