import { motion, AnimatePresence } from "framer-motion";
import { useIdentity, useIdentityStore } from "@/features/identity/useIdentity";
import { useNation } from "@/features/theme/useNation";
import { NATION_META, NATIONS } from "@/features/theme/nations";
import { buzz } from "@/lib/haptics";

interface NationToggleProps {
  size?: "sm" | "md";
  label?: boolean;
}

export function NationToggle({ size = "md", label = false }: NationToggleProps) {
  const { nation, setNation } = useNation();
  const { identity } = useIdentity();
  const meta = NATION_META[nation];

  async function cycle() {
    buzz("light");
    const idx = NATIONS.indexOf(nation);
    const next = NATIONS[(idx + 1) % NATIONS.length];
    setNation(next);
    // Persist on identity if present
    if (identity) {
      useIdentityStore.getState().complete({
        name: identity.name,
        age: identity.age,
        nation: next,
        handle: identity.handle,
      });
    }
  }

  const dim = size === "sm" ? "h-9 w-9" : "h-11 w-11";

  return (
    <button
      onClick={cycle}
      aria-label={`Switch nation (currently ${meta.name})`}
      className={`relative inline-flex items-center gap-2 rounded-full p-[2px] transition active:scale-95`}
      style={{
        background: `conic-gradient(from 180deg, ${meta.primary}, ${meta.deep}, ${meta.accent}, ${meta.primary})`,
        boxShadow: `0 0 24px ${meta.primary}55`,
      }}
    >
      <span
        className={`${dim} flex items-center justify-center rounded-full bg-ink/90 backdrop-blur`}
      >
        <AnimatePresence mode="popLayout">
          <motion.span
            key={nation}
            initial={{ scale: 0.5, opacity: 0, rotate: -45 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.5, opacity: 0, rotate: 45 }}
            transition={{ type: "spring", stiffness: 340, damping: 18 }}
            className="text-lg"
            style={{ color: meta.accent }}
          >
            {meta.symbol}
          </motion.span>
        </AnimatePresence>
      </span>
      {label && (
        <span className="title pr-3 text-xs uppercase tracking-[0.3em]">
          {meta.name}
        </span>
      )}
    </button>
  );
}
