import "server-only";
import { isIP } from "node:net";
import { headers } from "next/headers";

const attempts = new Map<string, number>();
const windowMs = 60_000;
let resetAt = 0;

export async function allowLoginAttempt() {
  const address = process.env.VERCEL === "1" ? (await headers()).get("x-vercel-forwarded-for") ?? "" : "";
  const key = isIP(address) ? address : "local";
  const now = Date.now();

  if (now >= resetAt) {
    attempts.clear();
    resetAt = now + windowMs;
  }

  const count = attempts.get(key) ?? 0;
  if (count >= 8 || (count === 0 && attempts.size >= 512)) return false;

  attempts.set(key, count + 1);
  return true;
}
