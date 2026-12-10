"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Admin notifications: client code calls toast(); one <Toaster/> in the admin layout shows them. */
export type ToastKind = "success" | "error";
type Item = { id: number; kind: ToastKind; text: string };

let nextId = 1;
const listeners = new Set<(t: Item) => void>();
const queue: Item[] = [];

export function toast(kind: ToastKind, text: string) {
  const item = { id: nextId++, kind, text };
  if (!listeners.size) queue.push(item);
  listeners.forEach((l) => l(item));
}

export function Toaster() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const add = (t: Item) => {
      setItems((cur) => [...cur.filter((x) => x.text !== t.text), t].slice(-4));
      window.setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== t.id)), t.kind === "error" ? 9000 : 5000);
    };
    listeners.add(add);
    queue.splice(0).forEach(add);
    return () => {
      listeners.delete(add);
    };
  }, []);
  return (
    <div aria-live="polite" className="adm-toasts">
      {items.map((t) => (
        <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={cn("adm-toast", t.kind === "error" ? "is-error" : "is-ok")}>
          {t.kind === "success" ? <CheckCircle2 aria-hidden="true" /> : <TriangleAlert aria-hidden="true" />}
          <p>{t.text}</p>
          <button type="button" onClick={() => setItems((cur) => cur.filter((x) => x.id !== t.id))} aria-label="Fermer">
            <X aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
