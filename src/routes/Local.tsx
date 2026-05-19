import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCoupleRoom } from "@/features/couple/useCoupleRoom";
import { QrDisplay } from "@/features/couple/QrDisplay";
import { QrScanner } from "@/features/couple/QrScanner";
import { MatchModal } from "@/features/couple/MatchModal";
import { SwipeDeck } from "@/features/swipe/SwipeDeck";
import { Page } from "@/components/AppShell";

type Screen = "menu" | "host" | "join-pick" | "join-scan" | "join-code" | "room";

function joinUrlForCode(code: string): string {
  const u = new URL(window.location.origin + "/local");
  u.searchParams.set("join", code);
  return u.toString();
}

function codeFromQrText(text: string): string {
  try {
    const u = new URL(text);
    const c = u.searchParams.get("join");
    if (c) return c.toUpperCase();
  } catch {}
  return text.trim().toUpperCase();
}

export default function Local() {
  const room = useCoupleRoom("local");
  const [screen, setScreen] = useState<Screen>("menu");
  const [manualCode, setManualCode] = useState("");
  const [params] = useSearchParams();
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);

  useEffect(() => {
    const j = params.get("join");
    if (j && room.status === "idle") {
      setScreen("room");
      room.joinAsGuest(j);
    }
  }, [params, room]);

  useEffect(() => {
    if (room.role && screen !== "room") setScreen("room");
  }, [room.role, screen]);

  const currentMatch = room.matches[activeMatchIndex] ?? null;
  const dismissMatch = () => setActiveMatchIndex((i) => i + 1);

  function endRoom() {
    room.leave();
    setScreen("menu");
    setActiveMatchIndex(0);
  }

  const showEndButton =
    room.status === "ready" || room.status === "waiting" || room.status === "connecting";

  return (
    <Page size="md">
      <div className="mb-3 flex items-center justify-between">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Local · in the same room
        </div>
        {showEndButton && (
          <button onClick={endRoom} className="btn btn-ghost px-3 py-1.5 text-xs">
            End
          </button>
        )}
      </div>

      {screen === "menu" && (
        <div>
          <div className="glass-strong rounded-3xl p-6">
            <div className="title text-2xl">No internet needed.</div>
            <div className="subtle mt-2 text-sm">
              After your friend scans your QR, the deck streams between phones
              over WebRTC — they can stay on airplane mode.
            </div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3">
            <button
              className="btn btn-primary py-4 text-base"
              onClick={() => {
                setScreen("host");
                room.startHost();
              }}
            >
              Host this room
            </button>
            <button
              className="btn btn-ghost py-4 text-base"
              onClick={() => setScreen("join-pick")}
            >
              Join someone's room
            </button>
          </div>
          <div className="subtle mt-6 text-center text-xs">
            Tip: install LetusSEE first so posters cache and work without signal.
          </div>
        </div>
      )}

      {screen === "join-pick" && (
        <div className="grid grid-cols-1 gap-3">
          <button className="btn btn-primary py-4 text-base" onClick={() => setScreen("join-scan")}>
            Scan QR
          </button>
          <button className="btn btn-ghost py-4 text-base" onClick={() => setScreen("join-code")}>
            Enter code
          </button>
          <button className="btn btn-ghost py-3 text-sm" onClick={() => setScreen("menu")}>
            Back
          </button>
        </div>
      )}

      {screen === "join-scan" && (
        <div>
          <div className="title mb-3 text-center text-lg">Point at the QR</div>
          <QrScanner
            onResult={(text) => {
              const code = codeFromQrText(text);
              setScreen("room");
              room.joinAsGuest(code);
            }}
            onError={() => setScreen("join-code")}
          />
          <button className="btn btn-ghost mt-4 w-full" onClick={() => setScreen("join-code")}>
            Type code instead
          </button>
        </div>
      )}

      {screen === "join-code" && (
        <div>
          <div className="title mb-2 text-2xl">Enter the room code</div>
          <p className="subtle mb-6 text-sm">Six letters or numbers from the host's screen.</p>
          <input
            autoFocus
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value.toUpperCase())}
            placeholder="e.g. K7XQ2M"
            maxLength={8}
            className="glass w-full rounded-2xl px-5 py-4 text-center text-2xl font-mono tracking-[0.4em] outline-none placeholder:text-white/30"
          />
          <div className="mt-6 flex gap-3">
            <button onClick={() => setScreen("join-pick")} className="btn btn-ghost flex-1">
              Back
            </button>
            <button
              onClick={() => {
                if (manualCode.trim().length >= 4) {
                  setScreen("room");
                  room.joinAsGuest(manualCode);
                }
              }}
              className="btn btn-primary flex-1 disabled:opacity-40"
              disabled={manualCode.trim().length < 4}
            >
              Join
            </button>
          </div>
        </div>
      )}

      {screen === "room" && (
        <div>
          {room.status === "waiting" && (
            <div className="flex flex-col items-center text-center">
              <div className="title text-sm uppercase tracking-[0.3em] text-white/60">
                Hand the phone over
              </div>
              <div className="title my-4 font-mono text-5xl tracking-[0.4em]">{room.code}</div>
              {room.code && <QrDisplay text={joinUrlForCode(room.code)} />}
              <div className="subtle mt-6 max-w-xs text-sm">
                Once they scan, the deck streams from this phone to theirs. They can stay offline after.
              </div>
            </div>
          )}

          {room.status === "connecting" && (
            <div className="flex flex-col items-center py-16">
              <div className="subtle">Linking up to room {room.code}…</div>
            </div>
          )}

          {room.status === "ready" && room.movies.length > 0 && (
            <div className="flex flex-col items-center">
              <div className="title mb-3 text-center text-xs uppercase tracking-[0.3em] text-white/60">
                In a room with {room.peerName ?? "your friend"}
              </div>
              <SwipeDeck
                movies={room.movies}
                mode="local"
                onSwipe={(m, action) => room.recordLocalSwipe(m.id, action)}
              />
              {room.matches.length > 0 && (
                <div className="subtle mt-5 text-xs">
                  {room.matches.length} film{room.matches.length > 1 ? "s" : ""} you both want ✨
                </div>
              )}
            </div>
          )}

          {room.status === "error" && (
            <div className="glass rounded-2xl p-5 text-sm">
              <div className="title mb-1">Couldn't open the room</div>
              <div className="subtle">{room.error}</div>
              <button onClick={endRoom} className="btn btn-primary mt-4 w-full">
                Back to menu
              </button>
            </div>
          )}

          {room.status === "closed" && (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="title text-xl">Room closed.</div>
              <button onClick={endRoom} className="btn btn-primary mt-4">
                Back to menu
              </button>
            </div>
          )}
        </div>
      )}

      <MatchModal
        match={currentMatch}
        peerName={room.peerName}
        onClose={dismissMatch}
      />
    </Page>
  );
}
