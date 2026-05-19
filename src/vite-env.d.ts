/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

interface ImportMetaEnv {
  readonly VITE_TMDB_BEARER: string;
  readonly VITE_TMDB_API_KEY: string;
  readonly VITE_JIKAN_BASE: string;
  readonly VITE_PEER_HOST: string;
  readonly VITE_PEER_PORT: string;
  readonly VITE_PEER_PATH: string;
  readonly VITE_PEER_SECURE: string;
  readonly VITE_OSRM_BASE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
