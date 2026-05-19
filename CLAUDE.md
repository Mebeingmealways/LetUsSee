# LetusSEE — Project Memory

> This file is the durable memory of the LetusSEE app. Every Claude session should read it first, and **append** to the Decision Log whenever a new decision is made. Never delete history; cross out with `~~strikethrough~~` if a decision is reversed.

---

## 1. Vision

LetusSEE is a **Tinder-for-movies PWA** whose whole purpose is connecting humans who want to watch the same film together — not curating a watchlist.

Three modes:

- **Solo (online):** match with any user worldwide currently in the swipe queue.
- **Couple (online):** two people in a private room swipe in sync; mutual likes become matches.
- **Local (offline-friendly):** two phones in the same room pair via QR + WebRTC and swipe together without needing the internet.

A fourth experience, **Nearby Discovery**, surfaces other users in the same geohash bucket who matched the same film in the last 24 hours, so strangers at a festival/campus/city can find each other and walk over (Leaflet + OSRM walking route).

## 2. Non-negotiable principles

- **No ratings shown anywhere.** Not stars, not 1–10, not "popular". Rate from your own soul.
- **No country filter.** World cinema, anime, animation, indie — all equal citizens.
- **All-free, all-OSS dependencies.** TMDB, Jikan, public PeerJS broker, OSM, OSRM, Leaflet. No paid SaaS.
- **No email/OTP at signup.** Anonymous device UUID + name + age is enough. Optional phone/email link comes later for cross-device recovery.
- **Offline-first.** PWA installable, service-worker cached, local-mode works on airplane mode after pairing.
- **Privacy by hashing.** Match IDs and locations leave the device only as hashes / coarse geohashes.

## 3. Decisions locked in (2026-05-17)

| Topic | Choice |
|---|---|
| Identity | Anonymous device UUID + name + age; optional phone/email link later |
| Online backend | Pure P2P WebRTC + tiny public signaling broker (PeerJS public broker first) |
| Movie data | TMDB primary, Jikan (MyAnimeList) for anime enrichment |
| Frontend stack | React + Vite + React-Three-Fiber + Tailwind + Framer Motion |
| Offline / install | vite-plugin-pwa, Workbox runtime caches for TMDB + posters |
| Theming | User picks a **nation** (Water/Fire/Wind/Earth); chrome + glass shaders tinted by nation; cards subtly tinted by genre |
| Local pairing | QR code + WebRTC data channel (works on iOS Safari too) |
| Nearby presence | Hybrid: signaling-broker ephemeral 24h presence (geohash + hashed match IDs) when online; BLE advertising fallback offline |
| Maps | Leaflet + OSM tiles + OSRM router |
| State | Zustand (in-memory) + Dexie (IndexedDB) |

## 4. Architecture

```
┌─────────────────────────────────────────────────────────┐
│  React PWA (vite-plugin-pwa, installable, offline-first)│
├─────────────────────────────────────────────────────────┤
│  UI layer:  R3F glass shaders · Framer Motion swipes    │
│             Tailwind tokens per nation                  │
├─────────────────────────────────────────────────────────┤
│  State:     Zustand (in-memory) + IndexedDB (Dexie)     │
│             Service worker caches posters/metadata      │
├─────────────────────────────────────────────────────────┤
│  Data:      TMDB SDK · Jikan SDK · local catalog cache  │
├─────────────────────────────────────────────────────────┤
│  Realtime:  PeerJS (WebRTC) · QR pairing · couple rooms │
│  Discovery: ngeohash · BLE Web API (where supported)    │
│  Maps:      Leaflet · OSM tile fetcher · OSRM client    │
└─────────────────────────────────────────────────────────┘
```

No persistent server is owned by us. Network dependencies are only: TMDB, Jikan, a public PeerJS broker, OSM tile CDN, OSRM public endpoint.

## 5. File layout

```
D:\letussee\
├── CLAUDE.md                  ← this file (project memory)
├── README.md
├── package.json
├── vite.config.ts             ← vite-plugin-pwa, R3F aliases
├── tailwind.config.ts         ← nation color tokens
├── public\
│   ├── manifest.webmanifest
│   ├── icons\                 ← maskable icons per nation
│   └── shaders\               ← .glsl for water/fire/wind/earth
├── src\
│   ├── main.tsx
│   ├── App.tsx
│   ├── routes\                ← onboarding · home · solo · couple · local · nearby · matches · profile
│   ├── features\
│   │   ├── identity\          ← UUID, name/age, optional phone link
│   │   ├── catalog\           ← TMDB + Jikan fetchers, normalized Movie type
│   │   ├── swipe\             ← deck, gesture, like/pass store, match detector
│   │   ├── solo\              ← random worldwide pairing via broker
│   │   ├── couple\            ← QR room create/join, sync swipe
│   │   ├── local\             ← QR pairing, WebRTC DataChannel
│   │   ├── nearby\            ← geohash presence, BLE fallback, map view
│   │   └── theme\             ← nation picker, R3F shaders, genre tints
│   ├── components\            ← GlassCard, ElementParticles, SwipeDeck, MovieDetail
│   ├── lib\
│   │   ├── tmdb.ts · jikan.ts
│   │   ├── peer.ts            ← PeerJS wrapper, room codes
│   │   ├── geohash.ts         ← ngeohash precision 6 (~1.2km buckets)
│   │   ├── ble.ts             ← Web Bluetooth advertising/scanning
│   │   ├── db.ts              ← Dexie schema: swipes, matches, presence
│   │   └── crypto.ts          ← hashing match IDs for privacy
│   └── styles\
│       └── nations\           ← water.css · fire.css · wind.css · earth.css
└── tests\                     ← Vitest + Playwright smoke
```

## 6. Nation tokens (hex)

| Nation | Primary | Deep | Accent | Mood |
|---|---|---|---|---|
| Water | `#4FC3F7` | `#0277BD` | `#B3E5FC` | flow, couple mode resonance |
| Fire | `#FF6B35` | `#C62828` | `#FFCDD2` | passion, solo energy |
| Wind | `#E0E7FF` | `#8B5CF6` | `#F3E8FF` | movement, nearby discovery |
| Earth | `#A1887F` | `#4E342E` | `#D7CCC8` | grounded, profile/library |

Genre tints (applied as faint card overlay, do not override nation chrome):
Action→Fire · Romance→Water · Adventure→Wind · Drama→Earth · Anime→Wind · Sci-Fi→Water · Horror→Fire · Documentary→Earth.

## 7. Glossary

- **Nation** — user's chosen element (Water/Fire/Wind/Earth). Themes the whole UI.
- **Deck** — current stack of swipeable movie cards.
- **Couple room** — private WebRTC room joined by QR; mutual likes = match.
- **Local room** — same as couple room, but the catalog itself is streamed over the data channel so the joiner doesn't need internet.
- **Solo queue** — global pool of users currently swiping; broker pairs randomly (or by genre filter).
- **Nearby bucket** — geohash precision-6 cell (~1.2km square); presence is published per bucket.
- **Match digest** — short hash of `(movieId, day)` used to compare matches without leaking which films.

## 8. Non-goals

- No country filter, no language filter at the catalog level (users see everything).
- No ratings, popularity scores, or "trending" metrics in the UI.
- No requirement for email/OTP at signup.
- No paid SaaS dependency. If a free tier limit is hit, prefer self-hosting over upgrading.
- No native shell (React Native, Capacitor) in v1 — PWA only.
- No tracking, analytics, or third-party scripts.

## 9. Phased build plan (status)

- [x] **Phase 0** — Foundations: Vite + Tailwind + PWA plugin + nation tokens
- [x] **Phase 1** — Onboarding: nation picker, name, age, UUID
- [x] **Phase 2** — Catalog: TMDB + Jikan clients, Movie type, Dexie cache
- [x] **Phase 3** — Swipe deck + GlassCard (Framer-Motion drag; R3F shaders deferred to polish)
- [x] **Phase 4** — Couple mode: PeerJS rooms, QR + scanner + manual code, sync swipe, match modal
- [x] **Phase 5** — Local mode: shared `useCoupleRoom("local")`, deck streams over data channel
- [x] **Phase 6** — Solo: queue-election (claim `letussee-solo-queue-v1` then `peer.disconnect()` to free it), chat panel after match
- [x] **Phase 7** — Nearby: geohash5 buckets, multi-peer presence room (one host relays), Leaflet+OSM map, OSRM walking route
- [x] **Phase 8** — Polish: profile, matches history, haptics, install hint
- [x] **Phase 9** — Shell + responsive: NavBar (with cycling NationToggle), BottomNav (mobile), AppShell + NationBackdrop (canvas particles per nation), `Page` wrapper. All routes restructured to use Page.
- [x] **Phase 10** — Perf: route-level `React.lazy`, Vite `manualChunks` (react/motion/peer/qr/leaflet/db/vendor), service worker now caches Google Fonts + jsdelivr CDN + OSM tiles + TMDB/Jikan.
- [x] **Phase 11** — SEO: rich OG/Twitter meta, JSON-LD WebApplication, robots.txt, sitemap.xml, anti-FOUC inline style.
- [x] **Phase 12** — Deployed to Cloudflare Pages: https://letussee.pages.dev (project `letussee`).
- [x] **Phase 13** — Polish II: splash screen (Dancing Script cursive letter-by-letter animation, session-once), MovieDetailModal (TMDB backdrops carousel + cast grid + crew list + mobile back button via pushState/popstate), MatchCelebration (canvas confetti per nation), swipe double-card bug fixed (useRef lock 450ms), hover glow on .glass/.glass-strong (explicit CSS + box-shadow/transform added to global transition), FOSS text removed from footer + meta.

## 10. Decision Log (append-only)

### 2026-05-17 — Initial plan locked
- Identity: anonymous UUID + optional phone/email link later.
- Online: pure P2P WebRTC + public PeerJS broker.
- Movie data: TMDB + Jikan.
- Stack: React + Vite + R3F + Tailwind + Framer Motion.
- Theming: user picks nation; cards tinted by genre.
- Local pairing: QR + WebRTC.
- Nearby: hybrid broker presence + BLE fallback.
- Maps: Leaflet + OSM + OSRM.
- Plan file: `C:\Users\rampy\.claude\plans\keep-a-claude-md-to-resilient-kite.md`.

<!-- Append new entries below this line with date and one-line summary -->

### 2026-05-18 — Brand rename, PWA icons, Supabase, keyboard a11y
- **Brand name** changed everywhere from "LetusSEE" → "Let Us See" (NavBar, SplashScreen, manifest, HTML meta, onboarding, InstallHint, FOUC div).
- **SplashScreen** rewritten: three word groups ["Let","Us","See"] animate in word-by-word (not letter-by-letter) using Dancing Script. "See" is italic + accent gradient. `document.fonts.load()` guard with 500ms fallback.
- **PWA icons** created via `scripts/gen-icons.mjs` (pure Node.js + zlib, no deps): `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, `apple-touch-icon.png` → `public/icons/`. Without these icons `beforeinstallprompt` never fires.
- **Keyboard a11y**: inputs in OnboardingFlow now submit on `Enter` key. Global `:focus-visible` ring added in CSS (2px solid nation-primary).
- **Supabase**: `@supabase/supabase-js` installed. `src/lib/supabase.ts` created with anon key only. Env vars `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` in `.env`. Service role key is never in frontend.
- **Custom domain**: `letussee.me` was already configured in Cloudflare Pages. Latest build deployed live.
- **Cloudinary decision**: NOT adopted — TMDB CDN + Workbox CacheFirst is already optimal; syncing to Cloudinary adds complexity, bandwidth cost, and potential TMDB ToS issue.

### 2026-05-17 — UI overhaul, code-splitting, SEO, Cloudflare deploy
- **Live URL**: https://letussee.pages.dev (Cloudflare Pages project `letussee`, production branch `main`). Re-deploy via `npx wrangler pages deploy dist --project-name=letussee --branch=main`.
- **Persistent shell**: `AppShell` wraps every authenticated route. `NavBar` (desktop) + `BottomNav` (mobile) + `NationBackdrop` (Canvas2D particles per nation with HSL palettes — water drips, fire embers rising, wind streaks, earth motes). `NationToggle` is a conic-gradient halo button that cycles Water→Fire→Wind→Earth and persists the choice on identity.
- **Smooth theme transitions**: `* { transition: background-color, border-color, color 600ms ease }` plus `@property --nation-primary` lets all nation-derived styles animate when the toggle fires. Canvas/img/video opted out of transitions.
- **Responsive**: Pages use `<Page size="md|lg|xl">` (max-w-xl / 3xl / 5xl). Home is `max-w-3xl` with cinematic `hero-title` (text gradient on Cinzel). NavBar collapses link list on mobile.
- **Code-splitting**: each route is `React.lazy`. Vendor split into react, react-router, motion, peer, qr (html5-qrcode is the heaviest — 100 KB gzip), leaflet, db, three, generic vendor. Initial home load ~45 KB gzip JS.
- **PWA caches**: Workbox now also caches Google Fonts (CSS + WOFF2), jsdelivr (Leaflet marker icons), plus existing TMDB / Jikan / OSM caches.
- **SEO/headers**: full OG + Twitter card + JSON-LD WebApplication. `_headers` sets `immutable` cache for hashed assets, `no-cache` for `/index.html` and `/sw.js`. `_redirects` makes deep links work (SPA fallback).

### 2026-05-17 — Phases 5–8 landed
- **Layout fix:** SwipeDeck previously relied on `h-full` + `absolute bottom-4`, which collapsed when the flex chain didn't propagate height. Now uses an aspect-ratio container (`aspect-[2/3.1]`) with action buttons in flow.
- **Exit animation:** switched to `Variants` with `custom` propagated via `<AnimatePresence custom={exitDir}>` so cards fly off in the direction the user swipes (TS-clean).
- **Phase 5 (`/local`)**: thin wrapper over `useCoupleRoom("local")`. UX copy emphasizes offline-after-pairing. Matches persisted with `mode: "local"`.
- **Phase 6 (`/solo`)**: `findSoloPartner()` in `lib/peer.ts` — try-guest-first, fall-back-to-host pattern on `letussee-solo-queue-v1`; host calls `peer.disconnect()` after pairing so the queue ID frees instantly. `useSoloRoom` adds a chat channel (`{t:"chat"}` messages). `Solo.tsx` shows ripple loader + chat drawer.
- **Phase 7 (`/nearby`)**: `lib/geohash.ts` (ngeohash + haversine + bearing), `lib/crypto.ts` (SubtleCrypto SHA-256 match digests), `usePresenceRoom` multi-peer pattern (first claim wins, host relays `{t:"announce"|"roster"|"leave"}` between guests), Leaflet + OSM tiles + OSRM walking route in `NearbyMap.tsx`. Match overlap computed against hashed digests of the last 24h of likes.
- **Phase 8 polish**: `Profile.tsx` (nation re-pick live re-tints app; reset wipes Dexie + reloads), `Matches.tsx` (live-query history with poster + peer + mode chip + relative time), `InstallHint.tsx` (`beforeinstallprompt` capture), `lib/haptics.ts` (`navigator.vibrate` patterns).

### 2026-05-17 — Phase 4 (couple mode) landed
- **Bugfix:** `useIdentity` was a per-component custom hook — onboarding completion didn't propagate to App, gating stuck on "Preparing the cinema…". Now a shared Zustand store (`useIdentityStore`) with an `init()` action; the `useIdentity()` hook is a thin subscriber that auto-inits.
- `lib/peer.ts` — PeerJS wrapper with `shortCode()` (6-char base32, no ambiguous chars), `hostRoom(code)`, `joinRoom(code)`. Broker via env (public `0.peerjs.com` default).
- `features/couple/useCoupleRoom.ts` — host fetches deck (TMDB mixed + Jikan), streams it to guest on connect; both sides record own swipes locally + broadcast; decentralized mutual-like detection.
- QR pairing: `QrDisplay` (qrcode lib) + `QrScanner` (html5-qrcode, environment-facing camera) + manual code fallback. Deep-link `/couple?join=CODE` auto-joins.
- `MatchModal` with confetti-style poster reveal; matches persist to Dexie `matches` table with `mode='couple'`.

### 2026-05-17 — Phases 0–3 landed
- TMDB Bearer auth (v4 read token), Jikan v4 for anime, normalized `Movie` type with **no rating fields**.
- `useMixedDeck` interleaves TMDB across 10 genres + Jikan top anime movies, caches in Dexie 7d, refreshes in background.
- `SwipeDeck` (Framer-Motion drag, WATCH/SKIP overlays, ★ superlike), `GlassCard` with genre-tint wash.
- `/browse` route wired and building cleanly. R3F custom glass shaders deferred to Phase 8 polish — pure CSS glass is doing the job for now.
