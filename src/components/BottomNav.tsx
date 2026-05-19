import { Link, useLocation } from "react-router-dom";

const TABS = [
  { to: "/", label: "Home", icon: "⌂" },
  { to: "/browse", label: "Browse", icon: "✦" },
  { to: "/nearby", label: "Nearby", icon: "◎" },
  { to: "/matches", label: "Matches", icon: "♥" },
  { to: "/profile", label: "Profile", icon: "◈" },
];

export function BottomNav() {
  const loc = useLocation();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 md:hidden">
      <div className="mx-auto max-w-md px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="glass-strong flex items-center justify-between rounded-full px-2 py-1.5">
          {TABS.map((t) => {
            const active =
              t.to === "/" ? loc.pathname === "/" : loc.pathname.startsWith(t.to);
            return (
              <Link
                key={t.to}
                to={t.to}
                className={`flex flex-1 flex-col items-center rounded-full py-1.5 text-[10px] uppercase tracking-widest transition ${
                  active ? "bg-white/15 text-white" : "text-white/65"
                }`}
              >
                <span className="text-lg leading-none">{t.icon}</span>
                <span className="mt-0.5">{t.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
