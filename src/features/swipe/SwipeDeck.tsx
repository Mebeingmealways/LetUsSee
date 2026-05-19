import { useMemo, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useTransform,
  type PanInfo,
  type Variants,
} from "framer-motion";
import type { Movie } from "@/features/catalog/Movie";
import { GlassCard } from "@/components/GlassCard";
import { recordSwipe, type SwipeAction } from "./useSwipeStore";
import { buzz } from "@/lib/haptics";

interface SwipeDeckProps {
  movies: Movie[];
  mode: "solo" | "couple" | "local" | "browse";
  peerId?: string;
  onSwipe?: (movie: Movie, action: SwipeAction) => void;
  onEmpty?: () => void;
  onCardTap?: (movie: Movie) => void;
}

const SWIPE_THRESHOLD = 100;
const VEL_THRESHOLD = 700;

// Each card owns its own MotionValue so there's no shared-state snap-back bug
const cardExitVariants: Variants = {
  exit: (dir: 1 | -1) => ({
    x: dir > 0 ? 700 : -700,
    rotate: dir > 0 ? 30 : -30,
    opacity: 0,
    transition: { duration: 0.28, ease: [0.32, 0, 0.67, 0] },
  }),
};

interface CardProps {
  movie: Movie;
  isTop: boolean;
  depth: number;
  onAdvance: (action: SwipeAction, dir: 1 | -1) => void;
  onCardTap?: (movie: Movie) => void;
}

function SwipeCard({ movie, isTop, depth, onAdvance, onCardTap }: CardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-280, 0, 280], [-15, 0, 15]);
  const lastDragEnd = useRef(0);

  function handleDragEnd(_: unknown, info: PanInfo) {
    lastDragEnd.current = Date.now();
    if (info.offset.x > SWIPE_THRESHOLD || info.velocity.x > VEL_THRESHOLD) {
      onAdvance("like", 1);
    } else if (info.offset.x < -SWIPE_THRESHOLD || info.velocity.x < -VEL_THRESHOLD) {
      onAdvance("pass", -1);
    } else {
      x.set(0);
    }
  }

  return (
    <motion.div
      className="absolute inset-0"
      initial={{ opacity: 0, y: 20, scale: 0.94 }}
      animate={{ opacity: 1, y: depth * 10, scale: 1 - depth * 0.045 }}
      variants={cardExitVariants}
      exit="exit"
      style={isTop ? { x, rotate, zIndex: 10 - depth } : { zIndex: 10 - depth }}
      drag={isTop ? "x" : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.65}
      onDragEnd={isTop ? handleDragEnd : undefined}
      onTap={
        isTop && onCardTap
          ? () => {
              if (Date.now() - lastDragEnd.current < 150) return;
              onCardTap(movie);
            }
          : undefined
      }
    >
      <GlassCard
        posterUrl={movie.posterUrl}
        backdropUrl={movie.backdropUrl}
        title={movie.title}
        year={movie.year}
        genres={movie.genres}
        runtime={movie.runtime}
        language={movie.language}
        synopsis={movie.synopsis}
        dragX={isTop ? x : undefined}
        depth={depth}
      />
    </motion.div>
  );
}

export function SwipeDeck({ movies, mode, peerId, onSwipe, onEmpty, onCardTap }: SwipeDeckProps) {
  const [index, setIndex] = useState(0);

  // Stored as a ref so it's set synchronously before the React re-render
  // AnimatePresence reads custom={exitDirRef.current} during that re-render
  const exitDirRef = useRef<1 | -1>(1);

  // Prevent double-advance from lingering gesture events
  const swipeLocked = useRef(false);
  const lockTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const visible = useMemo(() => movies.slice(index, index + 3), [movies, index]);

  function advance(action: SwipeAction, dir: 1 | -1) {
    if (swipeLocked.current) return;
    swipeLocked.current = true;
    if (lockTimer.current) clearTimeout(lockTimer.current);
    lockTimer.current = setTimeout(() => { swipeLocked.current = false; }, 400);

    // Set before setIndex so AnimatePresence reads the correct value
    exitDirRef.current = dir;

    const movie = movies[index];
    if (!movie) return;
    buzz(action === "pass" ? "light" : "match");
    recordSwipe({ movieId: movie.id, action, mode, peerId }).catch(() => {});
    onSwipe?.(movie, action);
    const next = index + 1;
    setIndex(next);
    if (next >= movies.length) onEmpty?.();
  }

  if (visible.length === 0) {
    return (
      <div className="flex w-full flex-col items-center py-10">
        <div className="title text-xl">No more films.</div>
        <div className="subtle mt-2 text-sm">Come back later for a fresh deck.</div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col items-center select-none">
      {/* Aspect-ratio container prevents height collapse */}
      <div className="relative w-full max-w-sm" style={{ aspectRatio: "2 / 3.1" }}>
        {/* custom={exitDirRef.current} is read during the re-render that removes the card */}
        <AnimatePresence custom={exitDirRef.current}>
          {visible
            .slice()
            .reverse()
            .map((m, i) => {
              const depth = visible.length - 1 - i;
              const isTop = depth === 0;
              return (
                <SwipeCard
                  key={m.id}
                  movie={m}
                  isTop={isTop}
                  depth={depth}
                  onAdvance={advance}
                  onCardTap={onCardTap}
                />
              );
            })}
        </AnimatePresence>
      </div>

      {/* Action buttons */}
      <div className="mt-5 flex items-center justify-center gap-6">
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => advance("pass", -1)}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-rose-400/60 bg-black/40 text-2xl text-rose-300 backdrop-blur hover:border-rose-400 hover:bg-rose-400/15"
          aria-label="Skip"
        >
          ✕
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => advance("superlike", 1)}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-300/70 bg-black/40 text-xl text-amber-200 backdrop-blur hover:border-amber-300 hover:bg-amber-300/15"
          aria-label="Super like"
        >
          ★
        </motion.button>
        <motion.button
          whileTap={{ scale: 0.88 }}
          onClick={() => advance("like", 1)}
          className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/70 bg-black/40 text-2xl text-emerald-300 backdrop-blur hover:border-emerald-400 hover:bg-emerald-400/15"
          aria-label="Watch with me"
        >
          ♥
        </motion.button>
      </div>
    </div>
  );
}
