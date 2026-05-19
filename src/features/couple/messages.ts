import type { Movie } from "@/features/catalog/Movie";
import type { Nation } from "@/features/theme/nations";

export type CoupleMsg =
  | { t: "hello"; name: string; nation: Nation }
  | { t: "deck"; movies: Movie[] }
  | { t: "swipe"; movieId: string; action: "like" | "pass" | "superlike" }
  | { t: "match"; movieId: string }
  | { t: "bye" };

export function isCoupleMsg(m: unknown): m is CoupleMsg {
  return (
    typeof m === "object" &&
    m !== null &&
    "t" in m &&
    typeof (m as { t: unknown }).t === "string"
  );
}
