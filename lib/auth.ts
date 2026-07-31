"use client";

const TOKEN_KEY = "ytdlp_token";
const COOKIE_NAME = "ytdlp_auth";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
  document.cookie = `${COOKIE_NAME}=${token}; path=/; max-age=86400; SameSite=Lax`;
}

export function clearToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  document.cookie = `${COOKIE_NAME}=; path=/; max-age=0`;
}

export function isAuthenticated(): boolean {
  return getToken() !== null;
}

export async function downloadVideo(url: string, format: string): Promise<void> {
  const token = getToken();
  if (!token) throw new Error("Not authenticated");

  const downloadUrl = `/api/download?url=${encodeURIComponent(url)}&format=${encodeURIComponent(format)}`;
  window.open(downloadUrl, "_blank");
}
