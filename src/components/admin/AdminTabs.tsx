"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

export type AdminTab = { id: string; label: string; hint?: string; badge?: string };

/**
 * Tab list for long admin forms (WAI-ARIA tabs: arrow keys move between tabs).
 * Panels stay in the DOM (hidden), so a single form still submits every field.
 */
export function AdminTabs({ tabs, value, onChange, label, vertical }: { tabs: AdminTab[]; value: string; onChange: (id: string) => void; label: string; vertical?: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (i: number) => {
    const n = (i + tabs.length) % tabs.length;
    onChange(tabs[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"} className={cn("adm-tabs", vertical && "adm-tabs--v")}>
      {tabs.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          id={`tab-${t.id}`}
          aria-selected={value === t.id}
          aria-controls={`panel-${t.id}`}
          tabIndex={value === t.id ? 0 : -1}
          className="adm-tab"
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            move(to);
          }}
        >
          <span className="adm-tab-l">
            {t.label}
            {t.badge && <span className="adm-tab-b">{t.badge}</span>}
          </span>
          {t.hint && <span className="adm-tab-h">{t.hint}</span>}
        </button>
      ))}
    </div>
  );
}

export function TabPanel({ id, active, children, className }: { id: string; active: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} data-tab={id} hidden={!active} className={className}>
      {children}
    </div>
  );
}

/** A hidden tab can't show the browser's "required field" bubble: open its tab, then report it. */
export function revealInvalid(e: React.FormEvent<HTMLFormElement>, setTab: (id: string) => void) {
  const field = e.target as HTMLInputElement;
  const panel = field.closest<HTMLElement>("[data-tab]");
  if (panel?.hidden && panel.dataset.tab) {
    setTab(panel.dataset.tab);
    window.setTimeout(() => field.reportValidity(), 0);
  }
}
