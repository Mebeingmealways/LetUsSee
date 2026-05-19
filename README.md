# Let Us See

Let Us See is a Tinder-for-movies PWA built to connect people who want to watch the same film together.
It focuses on discovery and real-world matches, not ratings or popularity.

Live: https://letussee.me

## What it does

- Swipe through films from world cinema and anime without ratings or country filters.
- Match with someone who liked the same film.
- Work online or locally with offline-friendly modes.

## Modes

- Solo (online): swipe with anyone in the global queue.
- Couple (online): two people in a private room swipe in sync.
- Local (offline-friendly): two phones pair by QR and keep swiping without internet.
- Nearby Discovery: surface local users who matched the same film recently.

## Principles

- No ratings, no popularity scores, no country filters.
- Anonymous identity: device UUID + name + age.
- Offline-first PWA with cached catalogs and posters.
- Privacy by hashing match IDs and coarse geohashes.
- All-free, all-OSS dependencies.

## Tech stack

- React + Vite + Tailwind + Framer Motion
- Zustand + Dexie (IndexedDB)
- PeerJS (WebRTC), QR pairing
- Leaflet + OSM tiles + OSRM routing
- TMDB (movies) + Jikan (anime)

## Local development

1. Copy env template:

   cp .env.example .env

2. Set your TMDB key in .env:

   VITE_TMDB_API_KEY=your_key_here

3. Install and run:

   npm install
   npm run dev

## Build and preview

- Build: npm run build
- Preview: npm run preview -- --host

## Environment variables

Required:
- VITE_TMDB_API_KEY

Optional:
- VITE_JIKAN_BASE
- VITE_PEER_HOST
- VITE_PEER_PORT
- VITE_PEER_PATH
- VITE_PEER_SECURE
- VITE_OSRM_BASE
