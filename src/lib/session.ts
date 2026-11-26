import type { SessionTokens } from "@/types/auth";
import { apiBaseUrl } from "@/config/env";

const REFRESH_TOKEN_KEY = "yornee_admin_refresh_token";
const REFRESH_BUFFER_SECONDS = 60;

let accessToken: string | null = null;
let accessTokenExpiresAt: number | null = null;
let inFlightRefresh: Promise<string | null> | null = null;

type SessionListener = () => void;
const sessionInvalidatedListeners = new Set<SessionListener>();

export function onSessionInvalidated(listener: SessionListener): () => void {
  sessionInvalidatedListeners.add(listener);
  return () => sessionInvalidatedListeners.delete(listener);
}

function notifySessionInvalidated(): void {
  sessionInvalidatedListeners.forEach((listener) => listener());
}

export function getStoredRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
}

export function clearStoredRefreshToken(): void {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function setAccessToken(token: string, expiresAt: number): void {
  accessToken = token;
  accessTokenExpiresAt = expiresAt;
}

export function clearAccessToken(): void {
  accessToken = null;
  accessTokenExpiresAt = null;
}

export function clearSession(): void {
  clearAccessToken();
  clearStoredRefreshToken();
}

export function storeSession(session: SessionTokens): void {
  setAccessToken(session.accessToken, session.expiresAt);
  setStoredRefreshToken(session.refreshToken);
}

export function parseSessionResponse(data: unknown): SessionTokens {
  const root =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : {};

  const session =
    typeof root.session === "object" && root.session !== null
      ? (root.session as Record<string, unknown>)
      : root;

  const accessTokenValue = readString(session, "accessToken", "access_token");
  const refreshTokenValue = readString(session, "refreshToken", "refresh_token");
  const expiresIn = readNumber(session, "expiresIn", "expires_in");
  const expiresAt = readNumber(session, "expiresAt", "expires_at");
  const tokenType = readString(session, "tokenType", "token_type");
  const isAdmin = typeof session.isAdmin === "boolean" ? session.isAdmin : undefined;

  return {
    accessToken: accessTokenValue,
    refreshToken: refreshTokenValue,
    expiresIn,
    expiresAt,
    tokenType,
    isAdmin,
  };
}

function readString(
  obj: Record<string, unknown>,
  camel: string,
  snake: string
): string {
  const value = obj[camel] ?? obj[snake];
  if (typeof value !== "string" || !value) {
    throw new Error(`Invalid session response: missing ${camel}`);
  }
  return value;
}

function readNumber(
  obj: Record<string, unknown>,
  camel: string,
  snake: string
): number {
  const value = obj[camel] ?? obj[snake];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  throw new Error(`Invalid session response: missing ${camel}`);
}

export async function ensureFreshAccessToken(): Promise<string | null> {
  if (!accessToken) {
    return refreshAccessToken();
  }

  if (accessTokenExpiresAt === null) {
    return accessToken;
  }

  const now = Math.floor(Date.now() / 1000);
  if (accessTokenExpiresAt <= now + REFRESH_BUFFER_SECONDS) {
    return refreshAccessToken();
  }

  return accessToken;
}

export function refreshAccessToken(): Promise<string | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = runRefresh().finally(() => {
    inFlightRefresh = null;
  });

  return inFlightRefresh;
}

async function runRefresh(): Promise<string | null> {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) {
    return null;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ refreshToken }),
    });

    const contentType = response.headers.get("Content-Type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      await invalidateSession();
      return null;
    }

    const session = parseSessionResponse(payload);
    storeSession(session);
    return session.accessToken;
  } catch {
    await invalidateSession();
    return null;
  }
}

export async function invalidateSession(): Promise<void> {
  clearSession();
  notifySessionInvalidated();
}

export function hasStoredSession(): boolean {
  const refreshToken = getStoredRefreshToken();
  return !!refreshToken;
}
