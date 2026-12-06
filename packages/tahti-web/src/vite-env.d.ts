/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_TAHTI_API_URL?: string;
  readonly VITE_TAHTI_API_PROXY_TARGET?: string;
  readonly VITE_FORCE_MOCK?: string;
  /** Demo session: elevate mock user to admin when `1` (local/offline only). */
  readonly VITE_MOCK_ADMIN?: string;
  /** `1` force / `0` forbid silent mock fallback; default = allow in DEV only */
  readonly VITE_ALLOW_MOCK_FALLBACK?: string;
  /** `1` unlocks `/more` Screen atlas and other diagnostics-only chrome (beta sets this). */
  readonly VITE_ENABLE_DIAGNOSTICS?: string;
  /** Public Grafana base URL (default https://grafana.tahti.live). */
  readonly VITE_GRAFANA_URL?: string;
  readonly VITE_MEDIA_ORIGIN?: string;
  readonly VITE_CENTRIFUGO_WS?: string;
  readonly VITE_HCAPTCHA_SITEKEY?: string;
  /** `1` prefers the JWT access token + refresh cookie over the cookie session (cookie stays the fallback). */
  readonly VITE_AUTH_PREFER_TOKENS?: string;
  /** `1` (with VITE_AUTH_PREFER_TOKENS) drops the legacy session cookie: bearer token only, no cookie retry. */
  readonly VITE_AUTH_DROP_COOKIE_SESSION?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare const __APP_VERSION__: string;
declare const __COMMIT_HASH__: string;
declare const __BUILD_TIME__: string;
declare const __RELEASE_TAG_DATE__: string;

interface Window {
  __TAHTI_MOCK_UPLOAD_MS?: number;
}
