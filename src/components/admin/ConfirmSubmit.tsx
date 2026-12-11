"use client";

import { confirmDialog } from "./ConfirmDialog";

/** Submit button that asks in the admin's own window before a destructive action (cancel, delete). */
export function ConfirmSubmit({ message, confirm = "Supprimer", className, children }: { message: string; confirm?: string; className?: string; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      className={className}
      onClick={async (e) => {
        e.preventDefault();
        const btn = e.currentTarget;
        const [title, ...rest] = message.split(/(?<=\?) /);
        if (await confirmDialog({ title, body: rest.join(" ") || undefined, confirm, danger: true })) btn.form?.requestSubmit(btn);
      }}
    >
      {children}
    </button>
  );
}
