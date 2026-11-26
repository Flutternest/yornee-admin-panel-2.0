import { apiBaseUrl } from "@/config/env";
import {
  ensureFreshAccessToken,
  invalidateSession,
  refreshAccessToken,
} from "@/lib/session";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
  params?: object;
  _retry?: boolean;
}

function buildUrl(path: string, params?: object): string {
  if (!params) return path;

  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

function getErrorMessage(payload: unknown, status: number): string {
  if (typeof payload === "object" && payload !== null) {
    const record = payload as Record<string, unknown>;
    if (typeof record.message === "string" && record.message) {
      return record.message;
    }
    if (Array.isArray(record.message)) {
      return record.message.map(String).join(", ");
    }
  }

  return `Request failed with status ${status}`;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const contentType = response.headers.get("Content-Type") ?? "";
  const isJson = contentType.includes("application/json");
  const text = await response.text();

  if (!text) {
    if (!response.ok) {
      throw new ApiError(getErrorMessage(undefined, response.status), response.status);
    }
    return undefined as T;
  }

  let payload: unknown = text;
  if (isJson) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = text;
    }
  }

  if (!response.ok) {
    throw new ApiError(getErrorMessage(payload, response.status), response.status, payload);
  }

  return payload as T;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { body, auth = true, headers, _retry = false, ...rest } = options;

  if (!apiBaseUrl) {
    throw new ApiError("API base URL is not configured.", 0);
  }

  const requestHeaders = new Headers(headers);
  requestHeaders.set("Accept", "application/json");

  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (auth) {
    const token = await ensureFreshAccessToken();
    if (!token) {
      throw new ApiError("Authentication required.", 401);
    }
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${apiBaseUrl}${buildUrl(path, options.params)}`, {
    ...rest,
    headers: requestHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (auth && response.status === 401 && !_retry) {
    const token = await refreshAccessToken();
    if (token) {
      return apiRequest<T>(path, { ...options, _retry: true });
    }
    await invalidateSession();
  }

  return parseResponse<T>(response);
}
