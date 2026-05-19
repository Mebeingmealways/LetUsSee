import * as ng from "ngeohash";

/**
 * Geohash precision used across the app:
 *   precision 5 ≈ 4.9 km × 4.9 km cell  (used for "presence buckets")
 *   precision 6 ≈ 1.2 km × 600 m cell    (used for richer matching)
 */
export const PRESENCE_PRECISION = 5;
export const MATCH_PRECISION = 6;

export function encode(lat: number, lon: number, precision = PRESENCE_PRECISION): string {
  return ng.encode(lat, lon, precision);
}

export function decode(hash: string): { lat: number; lon: number } {
  const d = ng.decode(hash);
  return { lat: d.latitude, lon: d.longitude };
}

/** Haversine distance in meters. */
export function distanceMeters(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number }
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Compass bearing from a→b in degrees (0=N, 90=E, ...). */
export function bearingDegrees(
  a: { lat: number; lon: number },
  b: { lat: number; lon: number }
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const φ1 = toRad(a.lat);
  const φ2 = toRad(b.lat);
  const λ1 = toRad(a.lon);
  const λ2 = toRad(b.lon);
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
  const x =
    Math.cos(φ1) * Math.sin(φ2) -
    Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function compassPoint(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}
