/// <reference types="vite/client" />

interface ImportMetaEnv {
  // 'live' talks to the BFF on /api and /auth; anything else uses mock data. See README.
  readonly VITE_API?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
