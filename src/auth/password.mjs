import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const keyLength = 32;
const scryptOptions = { N: 32_768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const hashPattern = /^scrypt-v1\.([A-Za-z0-9_-]{22})\.([A-Za-z0-9_-]{43})$/;

function deriveKey(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, scryptOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await deriveKey(password, salt);
  return `scrypt-v1.${salt.toString("base64url")}.${key.toString("base64url")}`;
}

export function parsePasswordHash(value) {
  const match = hashPattern.exec(value);
  if (!match) return null;

  return {
    salt: Buffer.from(match[1], "base64url"),
    key: Buffer.from(match[2], "base64url"),
  };
}

export async function verifyPassword(password, hash) {
  const key = await deriveKey(password, hash.salt);
  return timingSafeEqual(key, hash.key);
}
