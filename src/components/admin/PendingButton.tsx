"use client";

import { useEffect } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import { markMessageOpened } from "@/app/admin/(protected)/messages/actions";

/** Submit button that shows its own pending label while the form posts. */
export function PendingButton({ children, pendingLabel, className }: { children: React.ReactNode; pendingLabel: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={className}>
      {pending && <Loader2 className="adm-spin" aria-hidden="true" />}
      {pending ? pendingLabel : children}
    </button>
  );
}

/** Marks an unread message as read once it is on screen. */
export function MarkOpened({ id }: { id: string }) {
  useEffect(() => {
    markMessageOpened(id);
  }, [id]);
  return null;
}
