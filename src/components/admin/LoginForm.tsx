"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Loader2 } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<"invalid" | "server" | null>(null);
  const [sending, setSending] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSending(true);
    const form = new FormData(e.currentTarget);
    const res = await signIn("credentials", { email: form.get("email"), password: form.get("password"), redirect: false });
    if (!res?.ok || res.error) {
      setSending(false);
      // CredentialsSignin = wrong email/password. Anything else = server problem
      // (database unreachable, NEXTAUTH_SECRET missing...): the server terminal prints the exact cause.
      return setError(res?.error === "CredentialsSignin" ? "invalid" : "server");
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="db-adm-login-form" aria-describedby={error ? "login-error" : undefined}>
      <label className="db-adm-login-field">
        <span>E-mail</span>
        <input name="email" type="email" autoComplete="username" inputMode="email" required autoFocus aria-invalid={error === "invalid" || undefined} />
      </label>
      <label className="db-adm-login-field">
        <span>Mot de passe</span>
        <span className="db-adm-login-pw">
          <input name="password" type={show ? "text" : "password"} autoComplete="current-password" required aria-invalid={error === "invalid" || undefined} />
          <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"} aria-pressed={show}>
            {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </span>
      </label>
      {error && (
        <p id="login-error" role="alert" className="db-adm-login-error">
          {error === "invalid"
            ? "E-mail ou mot de passe incorrect. Vérifiez les majuscules et réessayez."
            : "Connexion impossible pour le moment : le serveur ne répond pas. Réessayez dans une minute ; si cela continue, vérifiez la base de données (DATABASE_URL) et NEXTAUTH_SECRET."}
        </p>
      )}
      <button type="submit" disabled={sending} className="db-adm-login-btn">
        {sending && <Loader2 className="adm-spin" aria-hidden="true" />}
        {sending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
