"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<"invalid" | "server" | null>(null);
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSending(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false });
    setSending(false);
    if (!res?.ok || res.error) {
      // CredentialsSignin = wrong email/password. Anything else = server problem
      // (database unreachable, NEXTAUTH_SECRET missing...): the server terminal
      // prints the exact cause.
      return setError(res?.error === "CredentialsSignin" ? "invalid" : "server");
    }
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
      {error === "invalid" && (
        <p role="alert" className="text-small text-error">
          Connexion refusée. Vérifiez l&apos;email et le mot de passe.
        </p>
      )}
      {error === "server" && (
        <p role="alert" className="text-small text-error">
          Erreur serveur : la base de données est peut-être inaccessible. Regardez le terminal du serveur
          (npm run dev) — il indique la cause exacte — et vérifiez DATABASE_URL et NEXTAUTH_SECRET dans .env.
        </p>
      )}
      <button type="submit" disabled={sending} className="db-btn db-btn--main">
        Se connecter
      </button>
    </form>
  );
}
