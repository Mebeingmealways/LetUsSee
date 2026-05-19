import { Link, useLocation } from "react-router-dom";
import { NationToggle } from "./NationToggle";

const NAV_LINKS = [
  { to: "/browse", label: "Browse" },
  { to: "/solo", label: "Solo" },
  { to: "/couple", label: "Couple" },
  { to: "/local", label: "Local" },
  { to: "/nearby", label: "Nearby" },
  { to: "/matches", label: "Matches" },
];

export function NavBar() {
  const loc = useLocation();
  return (
    <header className="sticky top-0 z-40 w-full">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="title group flex items-center gap-2 text-lg tracking-[0.18em] sm:text-xl"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-nation-primary transition group-hover:scale-150" />
          Let Us <span className="text-nation-primary italic">See</span>
        </Link>

        <nav className="ml-2 hidden gap-1 md:flex">
          {NAV_LINKS.map((l) => {
            const active = loc.pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`rounded-full px-3 py-1.5 text-sm transition ${
                  active
                    ? "bg-white/15 text-white"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <NationToggle label />
          <Link
            to="/profile"
            className="hidden rounded-full bg-white/8 px-3 py-1.5 text-sm transition hover:bg-white/15 sm:inline-block"
          >
            Profile
          </Link>
        </div>
      </div>
    </header>
  );
}
