import { useLiveQuery } from "dexie-react-hooks";
import { db, type MatchRow, type MovieRow } from "@/lib/db";
import { Page } from "@/components/AppShell";

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  return `${days}d ago`;
}

export default function Matches() {
  const matches = useLiveQuery(
    async () => {
      const rows = await db.matches.orderBy("ts").reverse().toArray();
      const movies = await db.movies.bulkGet(rows.map((r) => r.movieId));
      return rows.map((r, i) => ({
        row: r,
        movie: movies[i] as MovieRow | undefined,
      })) as { row: MatchRow; movie?: MovieRow }[];
    },
    [],
    [] as { row: MatchRow; movie?: MovieRow }[]
  );

  return (
    <Page size="lg">
      <div className="mb-4">
        <div className="title text-xs uppercase tracking-[0.3em] text-white/60">
          Your matches
        </div>
        <div className="title mt-1 text-2xl">{matches.length} film{matches.length !== 1 ? "s" : ""}</div>
      </div>

      {matches.length === 0 && (
        <div className="glass mt-8 rounded-2xl p-6 text-center">
          <div className="title">No matches yet.</div>
          <div className="subtle mt-2 text-sm">
            Pair up in Couple or Solo and ♥ the same film as someone else.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {matches.map(({ row, movie }) => (
          <div
            key={row.id}
            className="glass flex items-center gap-4 overflow-hidden rounded-2xl p-3"
          >
            {movie?.posterUrl ? (
              <img
                src={movie.posterUrl}
                alt={movie.title}
                className="h-20 w-14 flex-shrink-0 rounded-lg object-cover"
              />
            ) : (
              <div className="h-20 w-14 flex-shrink-0 rounded-lg bg-white/10" />
            )}
            <div className="min-w-0 flex-1">
              <div className="title truncate text-base">
                {movie?.title ?? row.movieId}
              </div>
              <div className="subtle truncate text-xs">
                {movie?.year ?? ""} {movie?.genres?.slice(0, 2).join(" · ")}
              </div>
              <div className="mt-1 text-xs">
                <span className="rounded-full bg-nation-primary/30 px-2 py-0.5">
                  {row.mode}
                </span>{" "}
                {row.peerName && (
                  <span className="subtle">with {row.peerName}</span>
                )}
              </div>
            </div>
            <div className="subtle whitespace-nowrap text-right text-xs">
              {timeAgo(row.ts)}
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}
