"use client";

import { useState, type ReactNode } from "react";

export function RoomsSwitch({
  suitesLabel,
  buyoutLabel,
  suites,
  buyout,
}: {
  suitesLabel: string;
  buyoutLabel: string;
  suites: ReactNode;
  buyout: ReactNode;
}) {
  const [tab, setTab] = useState<"suites" | "buyout">("suites");
  return (
    <>
      <div className="db-switch" role="tablist" aria-label={`${suitesLabel} / ${buyoutLabel}`}>
        <button type="button" role="tab" aria-selected={tab === "suites"} className={tab === "suites" ? "on" : ""} onClick={() => setTab("suites")}>
          {suitesLabel}
        </button>
        <button type="button" role="tab" aria-selected={tab === "buyout"} className={tab === "buyout" ? "on" : ""} onClick={() => setTab("buyout")}>
          ✦ {buyoutLabel}
        </button>
      </div>
      {tab === "suites" ? suites : buyout}
    </>
  );
}
