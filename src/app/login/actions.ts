"use server";

import { redirect } from "next/navigation";
import { allowLoginAttempt } from "../../auth/login-attempts";
import { verifyPassword } from "../../auth/password.mjs";
import { clearSession, createSession, readLoginConfig } from "../../auth/session";

export async function login(
  _previousState: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const config = readLoginConfig();
  if (!config) return { error: "Akun Ruang SKD belum dikonfigurasi." };

  const username = formData.get("username");
  const password = formData.get("password");
  const incorrect = { error: "Username atau password salah." };
  if (typeof username !== "string" || username.length < 1 || username.length > 64 ||
      typeof password !== "string" || password.length < 1 || password.length > 256) {
    return incorrect;
  }

  if (!await allowLoginAttempt()) {
    return { error: "Percobaan login terlalu banyak. Coba lagi sebentar." };
  }

  const passwordMatches = await verifyPassword(password, config.passwordHash);
  if (username !== config.username || !passwordMatches) return incorrect;

  await createSession(config.sessionKey);
  redirect("/");
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
