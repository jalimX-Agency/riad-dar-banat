"use client";

import { useEffect, useRef, useState } from "react";
import { TriangleAlert } from "lucide-react";

/**
 * Admin confirmation window, in place of the browser's confirm():
 *   if (!(await confirmDialog({ title: "Supprimer…", confirm: "Supprimer", danger: true }))) return;
 * One <ConfirmHost/> in the admin layout shows it.
 */
export type ConfirmOptions = {
  title: string;
  /** what happens, in one or two short sentences */
  body?: string;
  /** the action, said on the button: "Supprimer", "Annuler la réservation" */
  confirm: string;
  cancel?: string;
  danger?: boolean;
};
type Request = ConfirmOptions & { resolve: (ok: boolean) => void };

let show: ((r: Request) => void) | null = null;

export function confirmDialog(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (!show) return resolve(window.confirm(opts.title));
    show({ ...opts, resolve });
  });
}

export function ConfirmHost() {
  const ref = useRef<HTMLDialogElement>(null);
  const [req, setReq] = useState<Request | null>(null);

  useEffect(() => {
    show = (r) => setReq((cur) => {
      cur?.resolve(false);
      return r;
    });
    return () => {
      show = null;
    };
  }, []);

  useEffect(() => {
    const d = ref.current;
    if (req && d && !d.open) d.showModal();
  }, [req]);

  const answer = (ok: boolean) => {
    req?.resolve(ok);
    setReq(null);
    ref.current?.close();
  };

  return (
    <dialog
      ref={ref}
      className="adm-confirm"
      role="alertdialog"
      aria-labelledby="adm-confirm-t"
      aria-describedby={req?.body ? "adm-confirm-b" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        answer(false);
      }}
      onClick={(e) => {
        if (e.target === ref.current) answer(false);
      }}
    >
      {req && (
        <div className="adm-confirm-in">
          {req.danger && <TriangleAlert className="adm-confirm-icon" aria-hidden="true" />}
          <h2 id="adm-confirm-t">{req.title}</h2>
          {req.body && <p id="adm-confirm-b">{req.body}</p>}
          <div className="adm-confirm-acts">
            {/* focus lands on "keep" so Enter never destroys by accident */}
            <button type="button" className="adm-btn" autoFocus onClick={() => answer(false)}>
              {req.cancel ?? "Retour"}
            </button>
            <button type="button" className={req.danger ? "adm-btn adm-btn--solid-danger" : "adm-btn adm-btn--primary"} onClick={() => answer(true)}>
              {req.confirm}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
