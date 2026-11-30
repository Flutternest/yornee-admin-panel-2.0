/**
 * Mirrors Flutter `Env` — staging vs prod API URLs.
 * @see yornee-2.0/lib/env/env.dart
 */

export type AppFlavor = "staging" | "prod" | "dev";

const FLAVOR_URLS: Record<AppFlavor, { apiBaseUrl: string; websocketBaseUrl: string }> = {
  staging: {
    apiBaseUrl: "https://staging.yornee.ca/api/v1",
    websocketBaseUrl: "https://staging.yornee.ca",
  },
  prod: {
    apiBaseUrl: "https://api.yornee.com/api/v1",
    websocketBaseUrl: "https://api.yornee.com",
  },
  dev: {
    apiBaseUrl: "http://localhost:3009/api/v1",
    websocketBaseUrl: "http://localhost:3009",
  }
};

function resolveFlavor(): AppFlavor {
  return import.meta.env.VITE_APP_FLAVOR?.trim().toLowerCase() as AppFlavor;
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/$/, "");
}

const flavor = resolveFlavor();
const flavorUrls = FLAVOR_URLS[flavor];

const apiBaseUrlOverride = import.meta.env.VITE_API_BASE_URL?.trim();

export const isProduction = flavor === "prod";
export const isStaging = flavor === "staging";

export const apiBaseUrl = stripTrailingSlash(apiBaseUrlOverride || flavorUrls.apiBaseUrl);

export const websocketBaseUrl = stripTrailingSlash(
  import.meta.env.VITE_WEBSOCKET_BASE_URL?.trim() || flavorUrls.websocketBaseUrl
);

/** On by default; set VITE_ENABLE_AUTH=false only for UI-only dev without a backend. */
export const isAuthEnabled = import.meta.env.VITE_ENABLE_AUTH !== "false";

export const env = {
  flavor,
  isProduction,
  isStaging,
  apiBaseUrl,
  websocketBaseUrl,
  isAuthEnabled,
} as const;
