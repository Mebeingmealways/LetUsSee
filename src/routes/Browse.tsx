import { useState } from "react";
import { motion } from "framer-motion";
import { useMixedDeck } from "@/features/catalog/useCatalog";
import { SwipeDeck } from "@/features/swipe/SwipeDeck";
import { Page } from "@/components/AppShell";
import { MovieDetailModal } from "@/components/MovieDetailModal";
import type { Movie } from "@/features/catalog/Movie";

// Skeleton stack shown while loading
function DeckSkeleton() {
  return (
    <div className="relative w-full max-w-sm" style={{ aspectRatio: "2 / 3.1" }}>
      {[2, 1, 0].map((depth) => (
        <div
          key={depth}
          className="absolute inset-0 overflow-hidden rounded-3xl border border-white/8"
          style={{
            transform: `translateY(${depth * 10}px) scale(${1 - depth * 0.045})`,
            background: "linear-gradient(135deg, rgb(255 255 255 / 0.06), rgb(0 0 0 / 0.15))",
            zIndex: 10 - depth,
          }}
        >
          {depth === 0 && (
            <div className="flex h-full flex-col">
              {/* Shimmer poster area */}
              <div className="flex-1 overflow-hidden">
                <motion.div
                  className="h-full w-full"
                  style={{
                    background:
                      "linear-gradient(90deg, rgb(255 255 255 / 0.04) 0%, rgb(255 255 255 / 0.1) 50%, rgb(255 255 255 / 0.04) 100%)",
                    backgroundSize: "200% 100%",
                  }}
                  animate={{ backgroundPosition: ["200% 0", "-200% 0"] }}
                  transition={{ repeat: Infinity, duration: 1.8, ease: "linear" }}
                />
              </div>
              {/* Shimmer text area */}
              <div className="p-5">
                <div className="mb-2 h-5 w-2/3 rounded-lg bg-white/8" />
                <div className="mb-3 h-3 w-1/3 rounded-md bg-white/5" />
                <div className="flex gap-1.5">
                  {[60, 80, 70].map((w, i) => (
                    <div key={i} className="h-4 rounded-full bg-white/6" style={{ width: w }} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Loading pill */}
      <div className="absolute inset-x-0 top-1/2 z-20 flex -translate-y-1/2 justify-center">
        <motion.div
          className="flex items-center gap-2 rounded-full border border-white/10 bg-black/70 px-4 py-2 text-xs text-white/50 backdrop-blur"
          animate={{ opacity: [0.6, 1, 0.6] }}
          transition={{ repeat: Infinity, duration: 1.5 }}
        >
          <motion.div
            className="h-3 w-3 rounded-full border border-nation-primary border-t-transparent"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 0.9, ease: "linear" }}
          />
          Loading world cinema…
        </motion.div>
      </div>
    </div>
  );
}

export default function Browse() {
  const { movies, loading, error, refresh } = useMixedDeck();
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);

  const showSkeleton = loading && movies.length === 0;
  const showError = error && movies.length === 0;

  return (
    <Page size="md">
      <div className="mb-3 flex items-center justify-between">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Browse · world cinema
        </div>
        <button onClick={refresh} className="btn btn-ghost px-3 py-1.5 text-xs">
          ↻ Refresh
        </button>
      </div>

      {showSkeleton && (
        <div className="flex w-full flex-col items-center">
          <DeckSkeleton />
          <div className="mt-5 flex items-center justify-center gap-6">
            {[14, 12, 14].map((size, i) => (
              <div
                key={i}
                className="rounded-full border border-white/8 bg-white/5"
                style={{ width: size * 4, height: size * 4 }}
              />
            ))}
          </div>
        </div>
      )}

      {showError && (
        <div className="glass m-4 rounded-2xl p-5 text-sm">
          <div className="title mb-1">Couldn't reach the catalog</div>
          <div className="subtle">{error}</div>
          <button onClick={refresh} className="btn btn-primary mt-4 w-full">
            Try again
          </button>
        </div>
      )}

      {movies.length > 0 && (
        <SwipeDeck
          movies={movies}
          mode="browse"
          onEmpty={refresh}
          onCardTap={setSelectedMovie}
        />
      )}

      <div className="subtle mt-6 text-center text-xs">
        Tap a card for details · swipe right to watch · left to skip
      </div>

      <MovieDetailModal movie={selectedMovie} onClose={() => setSelectedMovie(null)} />
    </Page>
  );
}
