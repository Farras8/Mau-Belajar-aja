import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { parsePasswordHash } from "./password.mjs";

const cookieName = "ruang_skd_session";
const sessionDuration = 8 * 60 * 60;
const base64Key = /^[A-Za-z0-9_-]{43}$/;
const sessionPattern = /^(v1\.(\d{1,12})\.[A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export function readLoginConfig() {
  const username = process.env.SKD_USERNAME ?? "";
  const encodedHash = process.env.SKD_PASSWORD_HASH ?? "";
  const secret = process.env.SKD_SESSION_SECRET ?? "";
  const passwordHash = parsePasswordHash(encodedHash);
  if (!/^[A-Za-z0-9._@-]{1,64}$/.test(username) || !passwordHash || !base64Key.test(secret)) {
    return null;
  }

  const sessionKey = createHmac("sha256", Buffer.from(secret, "base64url"))
    .update("ruang-skd/session-v1\0")
    .update(username)
    .update("\0")
    .update(encodedHash)
    .digest();
  return { username, passwordHash, sessionKey };
}

function sign(payload: string, key: Buffer) {
  return createHmac("sha256", key).update(payload).digest();
}

export async function hasSession() {
  const token = (await cookies()).get(cookieName)?.value;
  const match = token && sessionPattern.exec(token);
  if (!match || Number(match[2]) <= Math.floor(Date.now() / 1000)) return false;

  const config = readLoginConfig();
  return config !== null &&
    timingSafeEqual(sign(match[1], config.sessionKey), Buffer.from(match[3], "base64url"));
}

export async function createSession(sessionKey: Buffer) {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionDuration;
  const nonce = randomBytes(16).toString("base64url");
  const payload = `v1.${expiresAt}.${nonce}`;
  const signature = sign(payload, sessionKey).toString("base64url");
  (await cookies()).set(cookieName, `${payload}.${signature}`, { ...cookieOptions, maxAge: sessionDuration });
}

export async function clearSession() {
  (await cookies()).set(cookieName, "", { ...cookieOptions, maxAge: 0 });
}
