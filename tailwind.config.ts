import type { Config } from "tailwindcss";

/**
 * Nation tokens — Avatar: the Last Airbender inspired.
 * The whole app re-tints based on the user's chosen nation via CSS variables
 * (see src/styles/nations/*.css). Tailwind references those variables so
 * `bg-nation-primary` flips live when the nation changes.
 */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Live from CSS variables — swap by toggling [data-nation="water"|"fire"|"wind"|"earth"]
        nation: {
          primary: "rgb(var(--nation-primary) / <alpha-value>)",
          deep: "rgb(var(--nation-deep) / <alpha-value>)",
          accent: "rgb(var(--nation-accent) / <alpha-value>)",
          glow: "rgb(var(--nation-glow) / <alpha-value>)",
        },
        // Static nation palettes (for nation picker swatches)
        water: { 500: "#4FC3F7", 700: "#0277BD", 100: "#B3E5FC" },
        fire: { 500: "#FF6B35", 700: "#C62828", 100: "#FFCDD2" },
        wind: { 500: "#E0E7FF", 700: "#8B5CF6", 100: "#F3E8FF" },
        earth: { 500: "#A1887F", 700: "#4E342E", 100: "#D7CCC8" },
        ink: "#0b1020",
      },
      fontFamily: {
        display: ['"Cinzel"', "serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        glass:
          "0 8px 32px 0 rgba(0,0,0,0.37), inset 0 1px 0 rgba(255,255,255,0.18)",
        glow: "0 0 40px rgb(var(--nation-glow) / 0.55)",
      },
      backdropBlur: {
        glass: "18px",
      },
      keyframes: {
        ripple: {
          "0%": { transform: "scale(0.95)", opacity: "0.6" },
          "100%": { transform: "scale(1.4)", opacity: "0" },
        },
        flicker: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.85" },
        },
        drift: {
          "0%": { transform: "translateY(0)" },
          "100%": { transform: "translateY(-12px)" },
        },
      },
      animation: {
        ripple: "ripple 2.4s ease-out infinite",
        flicker: "flicker 1.6s ease-in-out infinite",
        drift: "drift 5s ease-in-out infinite alternate",
      },
    },
  },
  plugins: [],
} satisfies Config;
