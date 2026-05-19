export async function shortHash(input: string, hexLen = 12): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, hexLen);
}

/**
 * Stable per-day digest of (movieId, YYYY-MM-DD). Used to find users who
 * matched the same film today, without revealing which film to non-matchers.
 */
export async function matchDigest(movieId: string, date = new Date()): Promise<string> {
  const day = date.toISOString().slice(0, 10);
  return shortHash(`${movieId}|${day}`, 16);
}
