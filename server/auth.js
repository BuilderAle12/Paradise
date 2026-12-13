import { scryptSync, randomBytes, timingSafeEqual, createHmac } from "node:crypto";
import { COOKIE_NAME, LIMITS } from "./config.js";

// Formato del hash: scrypt:<salt hex>:<hash hex>
export function hashPassword(pw) {
  const salt = randomBytes(16);
  return `scrypt:${salt.toString("hex")}:${scryptSync(pw, salt, 64).toString("hex")}`;
}

export function verifyPassword(pw, stored) {
  const [alg, s, h] = String(stored).split(":");
  if (alg !== "scrypt" || !s || !h) return false;
  const expected = Buffer.from(h, "hex");
  if (expected.length === 0) return false;
  return timingSafeEqual(scryptSync(pw, Buffer.from(s, "hex"), expected.length), expected);
}

export function signSession(secret, ttlMs = LIMITS.sessionSeconds * 1000, now = Date.now()) {
  const payload = Buffer.from(JSON.stringify({ exp: now + ttlMs })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}

export function verifySession(secret, token, now = Date.now()) {
  if (!token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const good = createHmac("sha256", secret).update(payload).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== good.length || !timingSafeEqual(given, good)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof exp === "number" && exp > now;
  } catch {
    return false;
  }
}

export function getCookie(header, name) {
  for (const part of (header ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

export const sessionCookie = (token, dev) =>
  `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${LIMITS.sessionSeconds}${dev ? "" : "; Secure"}`;
export const clearCookie = () => `${COOKIE_NAME}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
