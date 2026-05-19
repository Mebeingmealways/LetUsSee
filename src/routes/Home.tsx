import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { NATION_META } from "@/features/theme/nations";
import { useNation } from "@/features/theme/useNation";
import { useIdentity } from "@/features/identity/useIdentity";
import { InstallHint } from "@/components/InstallHint";
import { Page } from "@/components/AppShell";

const MODES = [
  {
    to: "/solo",
    label: "Solo",
    desc: "Pair with a stranger swiping right now.",
    icon: "✦",
    accent: "fire",
  },
  {
    to: "/couple",
    label: "Couple",
    desc: "Private room. Two phones, one taste.",
    icon: "♥",
    accent: "water",
  },
  {
    to: "/local",
    label: "Local",
    desc: "Same room, no internet needed after pairing.",
    icon: "⟁",
    accent: "wind",
  },
  {
    to: "/nearby",
    label: "Nearby",
    desc: "Find people who matched the same film near you, today.",
    icon: "◎",
    accent: "earth",
  },
];

export default function Home() {
  const { nation } = useNation();
  const { identity } = useIdentity();
  const meta = NATION_META[nation];

  return (
    <Page size="lg">
      <section className="pt-6 sm:pt-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="text-center"
        >
          <div className="subtle title text-xs uppercase tracking-[0.4em]">
            {meta.symbol} {identity?.name ? `welcome, ${identity.name}` : "World cinema, no borders"}
          </div>
          <h1 className="hero-title mt-4 text-[clamp(2.5rem,7vw,5rem)] leading-[0.95]">
            Swipe a film.<br />Find your person.
          </h1>
          <p className="subtle mx-auto mt-5 max-w-xl text-base sm:text-lg">
            Tinder for films, but every match is a human who wants to watch it
            with you. No ratings — rate from your own soul.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/browse" className="btn btn-primary px-6 py-3 text-base">
              Start swiping
            </Link>
            <Link to="/couple" className="btn btn-ghost px-6 py-3 text-base">
              Open a couple room
            </Link>
          </div>
        </motion.div>
      </section>

      <section className="mt-14">
        <div className="title mb-4 px-1 text-xs uppercase tracking-[0.3em] text-white/60">
          Four ways to meet over a film
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {MODES.map((m, i) => (
            <motion.div
              key={m.to}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 + i * 0.05 }}
            >
              <Link
                to={m.to}
                className="glass group block overflow-hidden rounded-3xl p-5 transition hover:-translate-y-0.5 hover:shadow-[0_18px_60px_rgb(var(--nation-glow)/0.25)]"
              >
                <div className="flex items-start gap-4">
                  <div className="title flex h-12 w-12 items-center justify-center rounded-2xl bg-nation-primary/20 text-2xl text-nation-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] transition group-hover:bg-nation-primary/35">
                    {m.icon}
                  </div>
                  <div className="flex-1">
                    <div className="title text-lg">{m.label}</div>
                    <div className="subtle mt-1 text-sm leading-snug">{m.desc}</div>
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <div className="glass-strong rounded-3xl p-5 sm:p-7">
          <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
            Your nation: {meta.name.toUpperCase()}
          </div>
          <div className="title mt-2 text-2xl">{meta.tagline}</div>
          <p className="subtle mt-2 text-sm">
            Tap the toggle at the top of any page to cycle through Water, Fire,
            Wind, and Earth. The whole app shifts with you.
          </p>
        </div>
      </section>

      <InstallHint />

      <footer className="mt-14 mb-2 text-center">
        <div className="subtle text-xs tracking-[0.15em]">
          No ratings · No borders · Rate from your own soul
        </div>
      </footer>
    </Page>
  );
}
