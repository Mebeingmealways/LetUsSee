import { motion, AnimatePresence } from "framer-motion";
import type { Movie } from "@/features/catalog/Movie";
import { MatchCelebration } from "@/components/MatchCelebration";

interface MatchModalProps {
  match: { movie: Movie } | null;
  peerName: string | null;
  onClose: () => void;
}

export function MatchModal({ match, peerName, onClose }: MatchModalProps) {
  return (
    <AnimatePresence>
      {match && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.82, y: 36 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.85, y: 30 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="glass-strong relative w-full max-w-sm overflow-hidden rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Canvas confetti burst */}
            <MatchCelebration />

            {/* Match badge — animated in */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.15, type: "spring", stiffness: 380, damping: 20 }}
              className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-nation-accent/60 bg-nation-primary text-2xl shadow-[0_0_24px_rgb(var(--nation-glow)/0.6)]">
                ♥
              </div>
            </motion.div>

            <div className="relative aspect-[2/3] overflow-hidden">
              {match.movie.posterUrl && (
                <img
                  src={match.movie.posterUrl}
                  alt={match.movie.title}
                  className="h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 text-center">
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 }}
                  className="title text-xs uppercase tracking-[0.4em] text-nation-accent"
                >
                  It's a match
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.35 }}
                  className="title mt-2 text-3xl"
                >
                  {match.movie.title}
                </motion.div>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  className="subtle mt-2 text-sm"
                >
                  {peerName
                    ? `${peerName} and you both want this.`
                    : "Both of you want this."}
                </motion.div>
              </div>
            </div>

            <div className="flex gap-3 p-4">
              <button className="btn btn-ghost flex-1" onClick={onClose}>
                Keep swiping
              </button>
              <button className="btn btn-primary flex-1" onClick={onClose}>
                Watch tonight
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
