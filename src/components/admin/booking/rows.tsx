"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Trash2, X } from "lucide-react";
import { cancelBookings, deleteBookings } from "@/app/admin/(protected)/bookings/actions";
import { confirmDialog } from "@/components/admin/ConfirmDialog";
import { toast } from "@/components/admin/Toaster";
import { cn } from "@/lib/cn";

/**
 * The bookings list as the owner sees it right now: rows disappear or turn "Annulée" the moment the
 * action is confirmed, while the server works; a refused or failed row comes back with an error.
 * Also holds the selection for bulk actions.
 */
type Status = "REQUESTED" | "PAYMENT_PENDING" | "PAYMENT_REVIEW" | "CONFIRMED" | "CANCELLED";
export type RowInfo = { id: string; guest: string; status: Status };

type Ctx = {
  order: string[];
  hidden: Set<string>;
  selected: Set<string>;
  statusOf: (id: string) => Status | undefined;
  toggle: (id: string, range: boolean) => void;
  setAll: (on: boolean) => void;
  clear: () => void;
  remove: (ids: string[]) => Promise<void>;
  cancel: (ids: string[]) => Promise<void>;
};
const RowsCtx = createContext<Ctx | null>(null);
/** null outside the bookings list (the calendar opens the same booking window) */
export const useBookingRows = () => useContext(RowsCtx);

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

export function BookingRowsProvider({ rows, children }: { rows: RowInfo[]; children: React.ReactNode }) {
  const router = useRouter();
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [override, setOverride] = useState<Map<string, Status>>(() => new Map());
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const last = useRef<string | null>(null);

  const byId = useMemo(() => new Map(rows.map((r) => [r.id, r])), [rows]);
  const order = useMemo(() => rows.map((r) => r.id).filter((id) => !hidden.has(id)), [rows, hidden]);
  const statusOf = useCallback((id: string) => override.get(id) ?? byId.get(id)?.status, [override, byId]);

  // a row that left the list (filter, refresh) leaves the selection too
  useEffect(() => {
    setSelected((cur) => {
      const next = new Set([...cur].filter((id) => byId.has(id) && !hidden.has(id)));
      return next.size === cur.size ? cur : next;
    });
  }, [byId, hidden]);

  const toggle = useCallback(
    (id: string, range: boolean) => {
      setSelected((cur) => {
        const next = new Set(cur);
        const on = !cur.has(id);
        const from = last.current ? order.indexOf(last.current) : -1;
        const to = order.indexOf(id);
        // shift-click: the whole run between the last clicked row and this one
        const ids = range && from >= 0 && to >= 0 ? order.slice(Math.min(from, to), Math.max(from, to) + 1) : [id];
        ids.forEach((x) => (on ? next.add(x) : next.delete(x)));
        return next;
      });
      last.current = id;
    },
    [order],
  );
  const setAll = useCallback((on: boolean) => setSelected(on ? new Set(order) : new Set()), [order]);
  const clear = useCallback(() => setSelected(new Set()), []);

  const remove = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      setHidden((cur) => new Set([...cur, ...ids]));
      setSelected((cur) => new Set([...cur].filter((x) => !ids.includes(x))));
      try {
        const r = await deleteBookings(ids);
        if (r.failed.length) {
          setHidden((cur) => new Set([...cur].filter((x) => !r.failed.some((f) => f.id === x))));
          const names = r.failed.map((f) => byId.get(f.id)?.guest).filter(Boolean).join(", ");
          toast("error", `${plural(r.failed.length, "réservation n’a", "réservations n’ont")} pas pu être supprimée${r.failed.length > 1 ? "s" : ""} (${names}) : ${r.failed[0].error}`);
        }
        if (r.done.length) toast("success", `${plural(r.done.length, "réservation supprimée", "réservations supprimées")}.`);
      } catch {
        setHidden((cur) => new Set([...cur].filter((x) => !ids.includes(x))));
        toast("error", "La suppression a échoué (connexion ?). Les réservations sont revenues dans la liste ; réessayez.");
      }
      router.refresh();
    },
    [byId, router],
  );

  const cancel = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      const before = new Map(ids.map((id) => [id, override.get(id)]));
      const restore = (list: string[]) =>
        setOverride((cur) => {
          const next = new Map(cur);
          list.forEach((id) => (before.get(id) ? next.set(id, before.get(id)!) : next.delete(id)));
          return next;
        });
      setOverride((cur) => new Map([...cur, ...ids.map((id) => [id, "CANCELLED"] as const)]));
      setSelected(new Set());
      try {
        const r = await cancelBookings(ids);
        if (r.failed.length) {
          restore(r.failed.map((f) => f.id));
          const names = r.failed.map((f) => byId.get(f.id)?.guest).filter(Boolean).join(", ");
          toast("error", `${plural(r.failed.length, "réservation n’a", "réservations n’ont")} pas pu être annulée${r.failed.length > 1 ? "s" : ""} (${names}) : ${r.failed[0].error}`);
        }
        if (r.done.length) toast("success", `${plural(r.done.length, "réservation annulée", "réservations annulées")}. Les clients sont prévenus par e-mail.`);
      } catch {
        restore(ids);
        toast("error", "L’annulation a échoué (connexion ?). Les statuts sont revenus ; réessayez.");
      }
      router.refresh();
    },
    [byId, override, router],
  );

  const value = useMemo(
    () => ({ order, hidden, selected, statusOf, toggle, setAll, clear, remove, cancel }),
    [order, hidden, selected, statusOf, toggle, setAll, clear, remove, cancel],
  );
  return (
    <RowsCtx.Provider value={value}>
      {children}
      <BulkBar byId={byId} />
    </RowsCtx.Provider>
  );
}

const useRows = () => {
  const ctx = useContext(RowsCtx);
  if (!ctx) throw new Error("BookingRowsProvider missing");
  return ctx;
};

/** A list row: hidden at once when deleted, with its selection box first. */
export function BookingRow({ id, guest, children }: { id: string; guest: string; children: React.ReactNode }) {
  const { hidden, selected, toggle } = useRows();
  if (hidden.has(id)) return null;
  const on = selected.has(id);
  return (
    <tr className={cn(on && "is-selected")}>
      <td className="db-adm-check">
        <input
          type="checkbox"
          checked={on}
          aria-label={`Sélectionner la réservation de ${guest}`}
          onChange={() => undefined}
          onClick={(e) => toggle(id, e.shiftKey)}
        />
      </td>
      {children}
    </tr>
  );
}

export function SelectAllHead() {
  const { order, selected, setAll } = useRows();
  const ref = useRef<HTMLInputElement>(null);
  const all = order.length > 0 && order.every((id) => selected.has(id));
  const some = !all && order.some((id) => selected.has(id));
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = some;
  }, [some]);
  return (
    <th scope="col" className="db-adm-check">
      <input ref={ref} type="checkbox" checked={all} aria-label="Sélectionner toutes les réservations affichées" onChange={() => setAll(!all)} />
    </th>
  );
}

const PILL: Record<Status, { label: string; cls: string }> = {
  REQUESTED: { label: "En attente", cls: "db-adm-pill--req" },
  PAYMENT_PENDING: { label: "Paiement en attente", cls: "db-adm-pill--pay" },
  PAYMENT_REVIEW: { label: "Paiement en vérification", cls: "db-adm-pill--rev" },
  CONFIRMED: { label: "Confirmée", cls: "db-adm-pill--conf" },
  CANCELLED: { label: "Annulée", cls: "db-adm-pill--can" },
};

/** Status pill that shows "Annulée" as soon as a cancellation is confirmed. */
export function BookingPill({ id, status }: { id: string; status: Status }) {
  const ctx = useBookingRows();
  const s = ctx?.statusOf(id) ?? status;
  return <span className={`db-adm-pill ${PILL[s]?.cls ?? ""}`}>{PILL[s]?.label ?? s}</span>;
}

/** Floating bar while rows are selected: what can be done to all of them at once. */
function BulkBar({ byId }: { byId: Map<string, RowInfo> }) {
  const { selected, statusOf, clear, remove, cancel } = useRows();
  const ids = [...selected];
  const toCancel = ids.filter((id) => statusOf(id) !== "CANCELLED");
  const toDelete = ids.filter((id) => statusOf(id) === "CANCELLED");

  useEffect(() => {
    if (!ids.length) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) clear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ids.length, clear]);

  if (!ids.length) return null;

  const askCancel = async () => {
    const one = toCancel.length === 1 ? byId.get(toCancel[0])?.guest : null;
    const ok = await confirmDialog({
      title: one ? `Annuler la réservation de ${one} ?` : `Annuler ${toCancel.length} réservations ?`,
      body: `Chaque client avec une adresse e-mail est prévenu. Les nuits redeviennent libres.${toDelete.length ? " Les réservations déjà annulées ne changent pas." : ""}`,
      confirm: toCancel.length > 1 ? "Annuler les réservations" : "Annuler la réservation",
      danger: true,
    });
    if (ok) cancel(toCancel);
  };
  const askDelete = async () => {
    const one = toDelete.length === 1 ? byId.get(toDelete[0])?.guest : null;
    const ok = await confirmDialog({
      title: one ? `Supprimer définitivement la réservation de ${one} ?` : `Supprimer définitivement ${toDelete.length} réservations annulées ?`,
      body: `Cette action est irréversible.${toCancel.length ? " Les réservations qui ne sont pas annulées restent en place." : ""}`,
      confirm: "Supprimer",
      danger: true,
    });
    if (ok) remove(toDelete);
  };

  return (
    <div className="adm-bulk" role="region" aria-label="Actions sur la sélection">
      <p className="adm-bulk-n" aria-live="polite">
        {plural(ids.length, "sélectionnée", "sélectionnées")}
      </p>
      <button type="button" className="adm-bulk-btn" disabled={!toCancel.length} onClick={askCancel}>
        <Ban aria-hidden="true" /> Annuler{toCancel.length ? ` (${toCancel.length})` : ""}
      </button>
      <button
        type="button"
        className="adm-bulk-btn adm-bulk-btn--danger"
        disabled={!toDelete.length}
        title={toDelete.length ? undefined : "Seules les réservations annulées peuvent être supprimées"}
        onClick={askDelete}
      >
        <Trash2 aria-hidden="true" /> Supprimer{toDelete.length ? ` (${toDelete.length})` : ""}
      </button>
      <button type="button" className="adm-bulk-x" aria-label="Tout désélectionner (Échap)" onClick={clear}>
        <X aria-hidden="true" />
      </button>
    </div>
  );
}
