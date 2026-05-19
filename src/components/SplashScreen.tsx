import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { NationBackdrop } from "@/components/NationBackdrop";
import { useNation } from "@/features/theme/useNation";
import { NATION_META } from "@/features/theme/nations";

const WORDS = [
  { text: "Let", italic: false },
  { text: "Us", italic: false },
  { text: "See", italic: true },
];

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const { nation } = useNation();
  const meta = NATION_META[nation];
  const [fontReady, setFontReady] = useState(false);
  const [visible, setVisible] = useState(true);
  const dismissedRef = useRef(false);

  useEffect(() => {
    const fallback = setTimeout(() => setFontReady(true), 500);
    document.fonts
      .load(`700 72px "Dancing Script"`)
      .then(() => { clearTimeout(fallback); setFontReady(true); })
      .catch(() => { clearTimeout(fallback); setFontReady(true); });
    return () => clearTimeout(fallback);
  }, []);

  useEffect(() => {
    if (!fontReady) return;
    // 3 words × 150ms stagger + 200ms each + 1000ms hold
    const animDuration = 200 + WORDS.length * 150 + 1000;
    const t1 = setTimeout(() => { if (!dismissedRef.current) setVisible(false); }, animDuration);
    const t2 = setTimeout(() => { if (!dismissedRef.current) onDone(); }, animDuration + 600);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [fontReady, onDone]);

  function skip() {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    setVisible(false);
    setTimeout(onDone, 600);
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="splash"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.55 } }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-[#050816]"
          onClick={skip}
        >
          <NationBackdrop />

          <div className="relative z-10 flex flex-col items-center">
            {/* Ambient glow */}
            <motion.div
              className="pointer-events-none absolute -inset-24 rounded-full"
              animate={{ opacity: [0.1, 0.45, 0.1], scale: [0.8, 1.2, 0.8] }}
              transition={{ repeat: Infinity, duration: 3.5, ease: "easeInOut" }}
              style={{
                background: `radial-gradient(circle, ${meta.primary}44 0%, transparent 65%)`,
              }}
            />

            {/* Word row — animates word-by-word */}
            <div
              className="flex items-baseline gap-[0.25em] overflow-visible"
              style={{
                fontFamily: '"Dancing Script", cursive',
                fontSize: "clamp(3.5rem, 15vw, 7.5rem)",
                fontWeight: 700,
                lineHeight: 1.1,
                letterSpacing: "-0.01em",
              }}
            >
              {WORDS.map((word, i) => (
                <motion.span
                  key={word.text}
                  initial={{ opacity: 0, y: 32, scale: 0.72 }}
                  animate={fontReady ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 32, scale: 0.72 }}
                  transition={{
                    delay: 0.1 + i * 0.15,
                    duration: 0.55,
                    ease: [0.34, 1.56, 0.64, 1],
                  }}
                  style={
                    word.italic
                      ? {
                          fontStyle: "italic",
                          background: `linear-gradient(165deg, ${meta.accent} 0%, ${meta.primary} 55%, ${meta.deep} 100%)`,
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          backgroundClip: "text",
                          filter: `drop-shadow(0 3px 22px ${meta.primary}cc)`,
                        }
                      : {
                          background: `linear-gradient(165deg, #fff 0%, ${meta.accent} 55%, ${meta.primary}bb 100%)`,
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          backgroundClip: "text",
                          filter: `drop-shadow(0 2px 14px ${meta.primary}66)`,
                        }
                  }
                >
                  {word.text}
                </motion.span>
              ))}
            </div>

            {/* Tagline */}
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={fontReady ? { opacity: 1, y: 0 } : { opacity: 0, y: 6 }}
              transition={{ delay: 0.1 + WORDS.length * 0.15 + 0.25, duration: 0.5 }}
              className="mt-3 text-xs uppercase tracking-[0.5em] text-white/45"
              style={{ fontFamily: "Inter, system-ui, sans-serif" }}
            >
              Swipe a film · Find your person
            </motion.p>

            {/* Accent line */}
            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={fontReady ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
              transition={{ delay: 0.1 + WORDS.length * 0.15, duration: 0.5 }}
              className="mt-2 h-px rounded-full"
              style={{
                width: "55%",
                background: `linear-gradient(90deg, transparent, ${meta.primary}66, transparent)`,
                transformOrigin: "center",
              }}
            />
          </div>

          {/* Tap to skip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.28 }}
            transition={{ delay: 1.5, duration: 0.5 }}
            className="absolute bottom-8 text-xs tracking-[0.25em] text-white/50 select-none"
            style={{ fontFamily: "Inter, system-ui, sans-serif" }}
          >
            TAP TO SKIP
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
