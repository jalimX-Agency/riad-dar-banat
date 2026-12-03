"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { sendMessage } from "@/app/[locale]/contact/actions";

export function ContactForm() {
  const t = useTranslations("contact");
  const locale = useLocale();
  const [form, setForm] = useState({ name: "", email: "", phone: "", body: "" });
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError(null);
    const res = await sendMessage({ ...form, locale });
    if (res.ok) setState("sent");
    else {
      setState("idle");
      setError(t(`errors.${res.error}`));
    }
  }

  if (state === "sent") {
    return (
      <div className="db-card" role="status">
        <h2 className="text-display-s">{t("sentTitle")}</h2>
        <p className="mt-2 text-ink/75">{t("sentLead")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="db-card grid gap-4">
      <h2 className="text-display-s">{t("formTitle")}</h2>
      {error && <p className="text-rose" role="alert">{error}</p>}
      <div>
        <label htmlFor="c-name">{t("name")}</label>
        <input id="c-name" className="db-input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-email">{t("emailField")}</label>
        <input id="c-email" type="email" className="db-input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" />
      </div>
      <div>
        <label htmlFor="c-phone">{t("phone")}</label>
        <input id="c-phone" type="tel" className="db-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" />
      </div>
      <div>
        <label htmlFor="c-body">{t("message")}</label>
        <textarea id="c-body" className="db-input" required rows={5} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
      </div>
      <button type="submit" disabled={state === "sending"} className="db-btn db-btn--main justify-self-start disabled:opacity-60">
        {t("send")}
      </button>
    </form>
  );
}
