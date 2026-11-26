export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  expiresAt: number;
  tokenType: string;
  isAdmin?: boolean;
}

export interface User {
  id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  primaryMethod: string;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
