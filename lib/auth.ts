const LS_ACCESS = "gq_at";
const LS_REFRESH = "gq_rt";
export const ACCESS_COOKIE = "gq_access";
export const AUTH_COOKIE = "gq_auth";

/** Match backend default refresh token lifetime (days). */
const AUTH_MAX_AGE_SEC = 60 * 60 * 24 * 7;

function writeCookie(name: string, value: string, maxAgeSec: number): void {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax`;
}

function clearCookie(name: string): void {
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function setSession(accessToken: string, refreshToken: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(LS_ACCESS, accessToken);
  localStorage.setItem(LS_REFRESH, refreshToken);
  writeCookie(ACCESS_COOKIE, accessToken, AUTH_MAX_AGE_SEC);
  writeCookie(AUTH_COOKIE, "1", AUTH_MAX_AGE_SEC);
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(LS_ACCESS);
  localStorage.removeItem(LS_REFRESH);
  clearCookie(ACCESS_COOKIE);
  clearCookie(AUTH_COOKIE);
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(LS_ACCESS);
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(LS_REFRESH);
}
