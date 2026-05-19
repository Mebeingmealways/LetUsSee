type Pattern = "light" | "match" | "error";

const PATTERNS: Record<Pattern, number | number[]> = {
  light: 12,
  match: [10, 30, 10, 30, 60],
  error: [40, 20, 40],
};

export function buzz(pattern: Pattern = "light"): void {
  try {
    const v = (navigator as Navigator & { vibrate?: (p: number | number[]) => boolean }).vibrate;
    if (typeof v !== "function") return;
    const p = PATTERNS[pattern];
    v.call(navigator, Array.isArray(p) ? p : [p]);
  } catch {
    /* not supported */
  }
}
