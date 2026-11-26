import type { ChangePasswordPayload, LoginCredentials, SessionTokens, User } from "@/types/auth";
import { ApiError, apiRequest } from "@/lib/api";
import {
  clearSession,
  hasStoredSession,
  invalidateSession,
  parseSessionResponse,
  refreshAccessToken,
  storeSession,
} from "@/lib/session";

function mapUser(data: User): User {
  return {
    id: data.id,
    name: data.name,
    email: data.email ?? null,
    phone: data.phone ?? null,
    primaryMethod: data.primaryMethod,
    isAdmin: data.isAdmin,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

async function fetchCurrentUser(): Promise<User | null> {
  try {
    const user = await apiRequest<User>("/users/me");
    if (!user.isAdmin) {
      await invalidateSession();
      return null;
    }
    return mapUser(user);
  } catch {
    await invalidateSession();
    return null;
  }
}

export async function login(credentials: LoginCredentials): Promise<User> {
  const response = await apiRequest<SessionTokens>("/auth/admin/login", {
    method: "POST",
    body: credentials,
    auth: false,
  });

  const session = parseSessionResponse(response);
  if (session.isAdmin === false) {
    throw new Error("Access denied. Admin privileges required.");
  }

  storeSession(session);

  const user = await fetchCurrentUser();
  if (!user) {
    await invalidateSession();
    throw new Error("Unable to load admin profile.");
  }

  return user;
}

export async function restoreSession(): Promise<User | null> {
  if (!hasStoredSession()) {
    return null;
  }

  const token = await refreshAccessToken();
  if (!token) {
    return null;
  }

  return fetchCurrentUser();
}

export { fetchCurrentUser };

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>("/auth/logout", { method: "POST" });
  } catch {
    // Best effort — clear local session even if the API call fails.
  } finally {
    clearSession();
  }
}

export async function changePassword(_payload: ChangePasswordPayload): Promise<void> {
  throw new ApiError("Password change is not supported by the API yet.", 501);
}
