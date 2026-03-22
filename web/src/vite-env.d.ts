/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_DEFAULT_PROVIDER_ID?: string;
  readonly VITE_DEFAULT_FACILITY_ID?: string;
  readonly VITE_DEFAULT_CODER_AGENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
