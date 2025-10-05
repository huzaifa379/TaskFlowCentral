import type { User } from "@shared/schema";

const AUTH_KEY = "auth_token";
const USER_KEY = "auth_user";

export function setAuthToken(token: string) {
  localStorage.setItem(AUTH_KEY, token);
}

export function getAuthToken(): string | null {
  return localStorage.getItem(AUTH_KEY);
}

export function setAuthUser(user: User) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getAuthUser(): User | null {
  const user = localStorage.getItem(USER_KEY);
  return user ? JSON.parse(user) : null;
}

export function clearAuth() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(USER_KEY);
}

export function isAuthenticated(): boolean {
  return !!getAuthToken();
}

export function isAdmin(): boolean {
  const user = getAuthUser();
  return user?.role === "admin";
}
