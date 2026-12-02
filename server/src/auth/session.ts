import { createHash, randomBytes } from "node:crypto";

// C24 / P0.19 note: sessions do NOT depend on `SESSION_SECRET`. A cryptographically random 32-byte
// token is generated per session (`randomBytes(32)`); only its SHA-256 hash is stored; the cookie is
// HttpOnly + SameSite=Lax + Secure (production). `SESSION_SECRET` in env/render is retained for
// deployment convention/compatibility; no secret-keyed signing uses it. Never commit a real secret.
export const SESSION_COOKIE_NAME = "ic_session";
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function readCookie(header: string | undefined, name: string) {
  if (!header) return undefined;
  const cookie = header.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${name}=`));
  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : undefined;
}

export function createSessionCookie(token: string, expiresAt: Date) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Expires=${expiresAt.toUTCString()}${secure}`;
}

export function clearSessionCookie() {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE_NAME}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`;
}
