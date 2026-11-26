/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_FLAVOR?: "staging" | "prod";
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_WEBSOCKET_BASE_URL?: string;
  readonly VITE_ENABLE_AUTH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
