/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend origin, e.g. https://messmate-api.onrender.com. Empty string means same-origin (/api dev proxy). */
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
