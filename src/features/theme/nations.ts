export const NATIONS = ["water", "fire", "wind", "earth"] as const;
export type Nation = (typeof NATIONS)[number];

export interface NationMeta {
  id: Nation;
  name: string;
  tagline: string;
  primary: string;
  deep: string;
  accent: string;
  symbol: string; // unicode glyph until proper icons land
  particles: string; // CSS class to apply
}

export const NATION_META: Record<Nation, NationMeta> = {
  water: {
    id: "water",
    name: "Water",
    tagline: "Flow together. Find the films that move you.",
    primary: "#4FC3F7",
    deep: "#0277BD",
    accent: "#B3E5FC",
    symbol: "❄",
    particles: "particles-water",
  },
  fire: {
    id: "fire",
    name: "Fire",
    tagline: "Burn through the night with cinema that matters.",
    primary: "#FF6B35",
    deep: "#C62828",
    accent: "#FFCDD2",
    symbol: "✦",
    particles: "particles-fire",
  },
  wind: {
    id: "wind",
    name: "Wind",
    tagline: "Drift to new stories, new people, new screens.",
    primary: "#E0E7FF",
    deep: "#8B5CF6",
    accent: "#F3E8FF",
    symbol: "⟁",
    particles: "particles-wind",
  },
  earth: {
    id: "earth",
    name: "Earth",
    tagline: "Stand on stories that root you to others.",
    primary: "#A1887F",
    deep: "#4E342E",
    accent: "#D7CCC8",
    symbol: "◈",
    particles: "particles-earth",
  },
};

/** Apply nation to <html data-nation="..."> so CSS variables flip globally. */
export function applyNation(nation: Nation) {
  document.documentElement.setAttribute("data-nation", nation);
}

/** Map a TMDB / Jikan genre name to its elemental tint (used on card overlay). */
export function genreToNation(genre: string): Nation {
  const g = genre.toLowerCase();
  if (/(action|horror|thriller|war)/.test(g)) return "fire";
  if (/(romance|family|music|sci-?fi)/.test(g)) return "water";
  if (/(adventure|anime|fantasy|animation)/.test(g)) return "wind";
  return "earth";
}
