/// <reference types="vite/client" />

declare interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_TELEGRAM_BOT_NAME: string;
}

declare interface ImportMeta {
  readonly env: ImportMetaEnv;
}
