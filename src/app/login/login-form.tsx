"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import { ThemeToggle } from "../theme-toggle";
import { login } from "./actions";

export function LoginForm({ configured }: { configured: boolean }) {
  const [state, submit, pending] = useActionState(login, { error: null });
  const [username, setUsername] = useState("");

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <header className="login-header">
          <div className="login-brand">
            <Image src="/ruang-skd-logo-sore.png" alt="" width={44} height={44} unoptimized loading="eager" />
            <span>Ruang SKD</span>
          </div>
          <ThemeToggle />
        </header>
        <h1 id="login-title">Masuk</h1>
        {!configured && <p className="alert" role="status">Akun belum dikonfigurasi.</p>}
        <form className="login-form" action={submit} aria-busy={pending}>
          <label>
            Username
            <input name="username" type="text" autoComplete="username" autoCapitalize="none"
              spellCheck={false} required maxLength={64} value={username}
              onChange={(event) => setUsername(event.target.value)} disabled={!configured || pending} />
          </label>
          <label>
            Password
            <input name="password" type="password" autoComplete="current-password" required
              maxLength={256} disabled={!configured || pending} />
          </label>
          <div className="login-submit">
            <div className="login-feedback" role="status">
              {state.error && <p>{state.error}</p>}
            </div>
            <button className="button button-primary" type="submit" disabled={!configured || pending}>
              {pending ? "Sedang masuk…" : "Masuk"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
