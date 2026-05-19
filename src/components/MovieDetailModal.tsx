import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Movie } from "@/features/catalog/Movie";
import { fetchMovieExtended, type MovieDetailsExtended } from "@/lib/tmdb";

interface MovieDetailModalProps {
  movie: Movie | null;
  onClose: () => void;
}

export function MovieDetailModal({ movie, onClose }: MovieDetailModalProps) {
  const [extended, setExtended] = useState<MovieDetailsExtended | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeBackdrop, setActiveBackdrop] = useState(0);

  // Push history entry so mobile back button closes the modal
  useEffect(() => {
    if (!movie) return;
    setActiveBackdrop(0);
    window.history.pushState({ lssModal: true }, "");
    const handlePop = () => onClose();
    window.addEventListener("popstate", handlePop);
    return () => window.removeEventListener("popstate", handlePop);
  }, [movie, onClose]);

  // Fetch extended details
  useEffect(() => {
    if (!movie) { setExtended(null); return; }
    const tmdbId = movie.source === "tmdb" ? parseInt(movie.id.replace("tmdb:", ""), 10) : null;
    if (!tmdbId || isNaN(tmdbId)) return;
    setLoading(true);
    fetchMovieExtended(tmdbId)
      .then((data) => { setExtended(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [movie]);

  const allBackdrops: string[] = extended?.backdrops?.length
    ? extended.backdrops
    : movie?.backdropUrl
    ? [movie.backdropUrl]
    : [];

  function handleClose() {
    // If we pushed history, go back so popstate fires; otherwise call directly
    if (window.history.state?.lssModal) {
      window.history.back();
    } else {
      onClose();
    }
  }

  return (
    <AnimatePresence>
      {movie && (
        <motion.div
          key="movie-detail"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", stiffness: 320, damping: 32 }}
          className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-[#050816]"
          style={{ WebkitOverflowScrolling: "touch" }}
        >
          {/* Close / back button */}
          <button
            onClick={handleClose}
            className="fixed left-4 top-4 z-[70] flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white/80 backdrop-blur transition hover:bg-white/10"
            aria-label="Close"
          >
            ←
          </button>

          {/* Backdrop carousel */}
          {allBackdrops.length > 0 && (
            <div className="relative w-full overflow-hidden" style={{ aspectRatio: "16/9" }}>
              <motion.div
                className="flex h-full"
                animate={{ x: `-${activeBackdrop * 100}%` }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
              >
                {allBackdrops.map((url, i) => (
                  <img
                    key={i}
                    src={url}
                    alt=""
                    aria-hidden
                    className="h-full w-full flex-shrink-0 object-cover"
                    draggable={false}
                    loading={i === 0 ? "eager" : "lazy"}
                  />
                ))}
              </motion.div>

              {/* Bottom fade */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#050816] to-transparent" />

              {/* Navigation arrows */}
              {activeBackdrop > 0 && (
                <button
                  onClick={() => setActiveBackdrop((p) => p - 1)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-lg text-white/80"
                >
                  ‹
                </button>
              )}
              {activeBackdrop < allBackdrops.length - 1 && (
                <button
                  onClick={() => setActiveBackdrop((p) => p + 1)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-black/50 text-lg text-white/80"
                >
                  ›
                </button>
              )}

              {/* Dot indicators */}
              {allBackdrops.length > 1 && (
                <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
                  {allBackdrops.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setActiveBackdrop(i)}
                      className={`rounded-full transition-all ${
                        i === activeBackdrop ? "w-5 h-1.5 bg-white" : "w-1.5 h-1.5 bg-white/35"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Content */}
          <div className="mx-auto max-w-2xl px-5 pb-20 pt-5">
            {/* Header: poster + title */}
            <div className="flex gap-4">
              {movie.posterUrl && (
                <img
                  src={movie.posterUrl}
                  alt={movie.title}
                  className="h-28 w-20 flex-shrink-0 rounded-xl object-cover shadow-lg"
                  loading="eager"
                />
              )}
              <div className="flex-1">
                <h1 className="title text-2xl leading-tight text-white">{movie.title}</h1>
                {movie.originalTitle && movie.originalTitle !== movie.title && (
                  <div className="mt-1 text-sm italic text-white/50">{movie.originalTitle}</div>
                )}
                <div className="subtle mt-2 flex flex-wrap items-center gap-x-2 text-sm">
                  {movie.year && <span>{movie.year}</span>}
                  {movie.runtime && <span>· {movie.runtime} min</span>}
                  {movie.language && <span>· {movie.language.toUpperCase()}</span>}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {movie.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-nation-accent/30 bg-nation-primary/10 px-2.5 py-0.5 text-xs text-nation-accent"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Synopsis */}
            {movie.synopsis && (
              <div className="mt-6">
                <div className="title mb-2 text-xs uppercase tracking-[0.25em] text-white/40">Story</div>
                <p className="text-sm leading-relaxed text-white/78">{movie.synopsis}</p>
              </div>
            )}

            {/* Scenes thumbnails */}
            {allBackdrops.length > 1 && (
              <div className="mt-7">
                <div className="title mb-3 text-xs uppercase tracking-[0.25em] text-white/40">Scenes</div>
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {allBackdrops.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setActiveBackdrop(i);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className={`flex-shrink-0 overflow-hidden rounded-xl border-2 transition ${
                        i === activeBackdrop ? "border-nation-accent/70" : "border-white/10"
                      }`}
                      style={{ width: 110, aspectRatio: "16/9" }}
                    >
                      <img
                        src={url}
                        alt=""
                        aria-hidden
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Cast */}
            {extended?.cast && extended.cast.length > 0 && (
              <div className="mt-7">
                <div className="title mb-3 text-xs uppercase tracking-[0.25em] text-white/40">Cast</div>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                  {extended.cast.slice(0, 9).map((c, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="text-center"
                    >
                      <div className="mx-auto mb-1.5 h-16 w-16 overflow-hidden rounded-full border border-white/10 bg-white/5 shadow">
                        {c.profileUrl ? (
                          <img
                            src={c.profileUrl}
                            alt={c.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-2xl text-white/25">
                            👤
                          </div>
                        )}
                      </div>
                      <div className="text-xs font-semibold leading-tight text-white/88">{c.name}</div>
                      <div className="mt-0.5 line-clamp-1 text-[10px] leading-tight text-white/40">
                        {c.character}
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}

            {/* Crew */}
            {extended?.crew && extended.crew.length > 0 && (
              <div className="mt-7">
                <div className="title mb-3 text-xs uppercase tracking-[0.25em] text-white/40">Behind the lens</div>
                <div className="flex flex-col gap-2.5">
                  {extended.crew.map((c, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="h-9 w-9 flex-shrink-0 overflow-hidden rounded-full border border-white/10 bg-white/5">
                        {c.profileUrl ? (
                          <img src={c.profileUrl} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-white/25">👤</div>
                        )}
                      </div>
                      <div>
                        <span className="text-sm font-semibold text-white/88">{c.name}</span>
                        <span className="ml-2 rounded-full bg-white/8 px-2 py-0.5 text-xs text-white/45">
                          {c.job}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Loading spinner */}
            {loading && (
              <div className="mt-8 flex items-center justify-center gap-2.5 text-sm text-white/35">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                  className="h-4 w-4 rounded-full border border-white/20 border-t-white/60"
                />
                Loading details…
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
