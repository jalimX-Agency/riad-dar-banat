"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(false);
    setSending(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false });
    setSending(false);
    if (!res?.ok || res.error) return setError(true);
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="grid w-80 max-w-full gap-6">
      <label className="db-field">
        Email
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className="db-field">
        Mot de passe
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {error && (
        <p role="alert" className="text-small text-error">
          Connexion refusée. Vérifiez l&apos;email et le mot de passe.
        </p>
      )}
      <button type="submit" disabled={sending} className="db-btn db-btn--main">
        Se connecter
      </button>
    </form>
  );
}
