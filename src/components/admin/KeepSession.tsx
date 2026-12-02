"use client";

import { useEffect } from "react";

/** Renews the admin sign-in while the admin is in use (asking /api/auth/session sends back a cookie with a new expiry). */
export function KeepSession() {
  useEffect(() => {
    const renew = () => {
      if (document.visibilityState === "visible") fetch("/api/auth/session", { cache: "no-store", credentials: "same-origin" }).catch(() => {});
    };
    renew();
    const timer = window.setInterval(renew, 3 * 60 * 60 * 1000);
    document.addEventListener("visibilitychange", renew);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", renew);
    };
  }, []);
  return null;
}
