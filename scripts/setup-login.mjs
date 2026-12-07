import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../src/auth/password.mjs";

const envPath = new URL("../.env.local", import.meta.url);
const existingFileMessage = ".env.local sudah berisi konfigurasi. Cadangkan file itu sebelum menjalankan pengaturan ulang.";

function fail(message, exitCode = 1) {
  console.error(message);
  process.exitCode = exitCode;
}

async function readLocalEnv() {
  try {
    return await readFile(envPath, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function setupLogin() {
  if ((await readLocalEnv())?.trim()) return fail(existingFileMessage);
  if (!stdin.isTTY || !stdout.isTTY) return fail("Jalankan perintah ini dari terminal interaktif.");

  const hiddenOutput = new Writable({
    write(_chunk, _encoding, done) {
      done();
    },
  });
  const terminal = createInterface({ input: stdin, output: hiddenOutput, terminal: true, historySize: 0 });
  const cancellation = new AbortController();
  terminal.on("SIGINT", () => cancellation.abort());
  terminal.on("close", () => cancellation.abort());

  async function ask(label) {
    stdout.write(label);
    try {
      return await terminal.question("", { signal: cancellation.signal });
    } finally {
      stdout.write("\n");
    }
  }

  let username;
  let password;
  try {
    username = (await ask("Username: ")).trim();
    if (!/^[A-Za-z0-9._@-]{1,64}$/.test(username)) {
      return fail("Username harus terdiri dari 1–64 huruf ASCII, angka, titik, garis bawah, @, atau tanda hubung.");
    }

    password = await ask("Password (12–256 karakter): ");
    if (password.length < 12 || password.length > 256) {
      return fail("Gunakan password sepanjang 12–256 karakter.");
    }
    if (password !== await ask("Ulangi password: ")) return fail("Konfirmasi password berbeda.");
  } finally {
    terminal.close();
  }

  const passwordHash = await hashPassword(password);
  const sessionSecret = randomBytes(32).toString("base64url");
  const currentEnv = await readLocalEnv();
  if (currentEnv?.trim()) return fail(existingFileMessage);

  const separator = currentEnv && !currentEnv.endsWith("\n") ? "\n" : "";
  await writeFile(envPath, `${separator}SKD_USERNAME=${username}\nSKD_PASSWORD_HASH=${passwordHash}\nSKD_SESSION_SECRET=${sessionSecret}\n`, {
    flag: currentEnv === null ? "wx" : "a",
    mode: 0o600,
  });
  console.log("Konfigurasi login tersimpan di .env.local.");
}

try {
  await setupLogin();
} catch (error) {
  if (error.name === "AbortError") fail("Pengaturan login dibatalkan.", 130);
  else if (error.code === "EEXIST") fail(existingFileMessage);
  else fail("Pengaturan login gagal. Periksa izin tulis folder proyek.");
}
