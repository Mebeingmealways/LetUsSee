import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallHint() {
  const [evt, setEvt] = useState<BeforeInstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setEvt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!evt || hidden) return null;

  return (
    <div className="glass mt-4 flex items-center justify-between rounded-2xl px-4 py-3 text-sm">
      <span>
        Install Let Us See for full-screen swipes &amp; offline posters.
      </span>
      <div className="flex gap-2">
        <button
          onClick={() => setHidden(true)}
          className="btn btn-ghost px-3 py-1 text-xs"
        >
          Later
        </button>
        <button
          onClick={async () => {
            await evt.prompt();
            await evt.userChoice;
            setEvt(null);
          }}
          className="btn btn-primary px-3 py-1 text-xs"
        >
          Install
        </button>
      </div>
    </div>
  );
}
