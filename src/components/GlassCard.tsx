import { motion, type MotionValue, useMotionValue, useTransform } from "framer-motion";
import type { ReactNode } from "react";
import { genreToNation, NATION_META } from "@/features/theme/nations";

interface GlassCardProps {
  posterUrl: string | null;
  backdropUrl?: string | null;
  title: string;
  year?: number | null;
  genres: string[];
  runtime?: number | null;
  language?: string;
  synopsis?: string;
  dragX?: MotionValue<number>;
  depth?: number;
  onTap?: () => void;
  children?: ReactNode;
}

export function GlassCard({
  posterUrl,
  backdropUrl,
  title,
  year,
  genres,
  runtime,
  language,
  synopsis,
  dragX,
  depth = 0,
  onTap,
  children,
}: GlassCardProps) {
  const primaryGenre = genres[0] ?? "Drama";
  const tintNation = genreToNation(primaryGenre);
  const tint = NATION_META[tintNation];

  const fallback = useMotionValue(0);
  const x = dragX ?? fallback;
  const likeOpacity = useTransform(x, [40, 160], [0, 1]);
  const nopeOpacity = useTransform(x, [-160, -40], [1, 0]);

  return (
    <motion.div
      className="glass-strong relative h-full w-full overflow-hidden rounded-3xl"
      onTap={onTap}
    >
      {backdropUrl && (
        <img
          src={backdropUrl}
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 blur-lg"
          draggable={false}
        />
      )}

      <div className="relative z-10 flex h-full flex-col">
        <div className="relative flex-1 overflow-hidden">
          {posterUrl ? (
            <img
              src={posterUrl}
              alt={title}
              className="h-full w-full object-cover"
              loading={depth === 0 ? "eager" : "lazy"}
              draggable={false}
            />
          ) : (
            <div className="flex h-full items-center justify-center bg-black/40 text-white/40">
              No poster
            </div>
          )}

          <div
            className="pointer-events-none absolute inset-0 mix-blend-overlay"
            style={{
              background: `linear-gradient(160deg, ${tint.primary}33 0%, transparent 40%, ${tint.deep}44 100%)`,
            }}
          />

          {dragX && depth === 0 && (
            <>
              <motion.div
                className="pointer-events-none absolute left-4 top-6 rotate-[-14deg] rounded-xl border-4 border-emerald-400 px-4 py-1 text-2xl font-extrabold tracking-widest text-emerald-300"
                style={{ opacity: likeOpacity }}
              >
                WATCH
              </motion.div>
              <motion.div
                className="pointer-events-none absolute right-4 top-6 rotate-[14deg] rounded-xl border-4 border-rose-400 px-4 py-1 text-2xl font-extrabold tracking-widest text-rose-300"
                style={{ opacity: nopeOpacity }}
              >
                SKIP
              </motion.div>
            </>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent px-5 pb-5 pt-14">
            <div className="title text-2xl leading-tight">{title}</div>
            <div className="subtle mt-1 text-sm">
              {[year, runtime && `${runtime}m`, language?.toUpperCase()]
                .filter(Boolean)
                .join(" · ")}
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {genres.slice(0, 3).map((g) => (
                <span
                  key={g}
                  className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs"
                >
                  {g}
                </span>
              ))}
            </div>
            {synopsis && depth === 0 && (
              <div className="subtle mt-2 line-clamp-2 text-xs">{synopsis}</div>
            )}
          </div>
        </div>
      </div>

      {children}
    </motion.div>
  );
}
