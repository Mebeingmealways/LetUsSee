import { useState } from "react";
import { useSoloRoom } from "@/features/solo/useSoloRoom";
import { MatchModal } from "@/features/couple/MatchModal";
import { SwipeDeck } from "@/features/swipe/SwipeDeck";
import { Page } from "@/components/AppShell";

export default function Solo() {
  const room = useSoloRoom();
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [chatOpen, setChatOpen] = useState(false);

  const currentMatch = room.matches[activeMatchIndex] ?? null;

  return (
    <Page size="md">
      <div className="mb-3 flex items-center justify-between">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Solo · stranger in the world
        </div>
        {(room.status === "ready" || room.status === "searching") && (
          <button onClick={room.leave} className="btn btn-ghost px-3 py-1.5 text-xs">
            End
          </button>
        )}
      </div>

      {room.status === "idle" && (
        <div>
          <div className="glass-strong rounded-3xl p-6">
            <div className="title text-2xl">Find a stranger.</div>
            <div className="subtle mt-2 text-sm">
              You'll be paired with someone in the world swiping right now. Both ♥
              the same film and the chat opens.
            </div>
          </div>
          <button onClick={() => room.start()} className="btn btn-primary mt-4 w-full py-4 text-base">
            Spin the wheel
          </button>
          <div className="subtle mt-6 text-center text-xs">
            Global, free, anonymous. No accounts.
          </div>
        </div>
      )}

      {room.status === "searching" && (
        <div className="flex flex-col items-center py-16 text-center">
          <div className="relative mb-6 h-24 w-24">
            <div className="absolute inset-0 animate-ripple rounded-full bg-nation-primary/40" />
            <div className="absolute inset-2 animate-ripple rounded-full bg-nation-primary/30 [animation-delay:0.6s]" />
            <div className="absolute inset-5 rounded-full bg-nation-primary" />
          </div>
          <div className="title text-lg">Listening for a partner…</div>
          <div className="subtle mt-2 max-w-xs text-sm">
            Browsers on every continent can join. If no one's around, try again in a minute.
          </div>
          <button onClick={room.leave} className="btn btn-ghost mt-8 px-6 py-2 text-sm">
            Cancel
          </button>
        </div>
      )}

      {room.status === "ready" && room.movies.length > 0 && (
        <div className="flex flex-col items-center">
          <div className="title mb-3 text-center text-xs uppercase tracking-[0.3em] text-white/60">
            Swiping with {room.peerName ?? "a stranger"}
          </div>
          <SwipeDeck
            movies={room.movies}
            mode="solo"
            onSwipe={(m, action) => room.recordLocalSwipe(m.id, action)}
          />
          {room.matches.length > 0 && (
            <button
              onClick={() => setChatOpen((o) => !o)}
              className="glass mt-5 rounded-full px-4 py-2 text-xs"
            >
              {chatOpen
                ? "Hide chat"
                : `Open chat (${room.matches.length} match${room.matches.length > 1 ? "es" : ""})`}
            </button>
          )}
          {chatOpen && (
            <div className="glass mt-3 w-full max-w-sm rounded-2xl p-3">
              <div className="max-h-40 space-y-1 overflow-y-auto pr-1 text-sm">
                {room.chat.length === 0 && (
                  <div className="subtle text-center text-xs">
                    Say hi to {room.peerName ?? "your match"}.
                  </div>
                )}
                {room.chat.map((c, i) => (
                  <div
                    key={i}
                    className={
                      c.from === "me"
                        ? "ml-auto inline-block max-w-[80%] rounded-2xl bg-nation-primary/30 px-3 py-1 text-right"
                        : "mr-auto inline-block max-w-[80%] rounded-2xl bg-white/10 px-3 py-1"
                    }
                  >
                    {c.text}
                  </div>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  room.sendChat(chatInput);
                  setChatInput("");
                }}
                className="mt-2 flex gap-2"
              >
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Type…"
                  className="flex-1 rounded-xl bg-white/10 px-3 py-2 text-sm outline-none placeholder:text-white/40"
                />
                <button type="submit" className="btn btn-primary px-3 py-2 text-sm">
                  Send
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      {room.status === "error" && (
        <div className="glass rounded-2xl p-5 text-sm">
          <div className="title mb-1">Couldn't connect</div>
          <div className="subtle">{room.error}</div>
          <button onClick={() => room.start()} className="btn btn-primary mt-4 w-full">
            Try again
          </button>
        </div>
      )}

      {room.status === "closed" && (
        <div className="flex flex-col items-center py-12 text-center">
          <div className="title text-xl">Session ended.</div>
          <button onClick={() => room.start()} className="btn btn-primary mt-4">
            Find someone else
          </button>
        </div>
      )}

      <MatchModal
        match={currentMatch}
        peerName={room.peerName}
        onClose={() => {
          setActiveMatchIndex((i) => i + 1);
          setChatOpen(true);
        }}
      />
    </Page>
  );
}
