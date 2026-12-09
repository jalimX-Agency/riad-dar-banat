"use client";

import { useState } from "react";
import { unzipSync } from "fflate";
import { importRealData } from "@/app/admin/(protected)/import/actions";

type Entry = { key: string; blob: Blob; type: string };

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp4: "video/mp4", svg: "image/svg+xml" };

function entriesFromZip(buffer: ArrayBuffer): Entry[] {
  const files = unzipSync(new Uint8Array(buffer));
  const entries: Entry[] = [];
  for (const [path, data] of Object.entries(files)) {
    const clean = path.replace(/^photos-ready\//, "").replace(/^\.\//, "");
    const ext = clean.split(".").pop()?.toLowerCase() ?? "";
    const type = TYPES[ext];
    if (!type || data.length === 0) continue;
    if (!/^(rooms|gallery|hero|brand)\//.test(clean)) continue;
    entries.push({ key: clean, blob: new Blob([data.buffer as ArrayBuffer], { type }), type });
  }
  return entries.sort((a, b) => a.key.localeCompare(b.key));
}

export function ImportPanel() {
  const [status, setStatus] = useState<"idle" | "uploading" | "importing" | "done" | "error">("idle");
  const [progress, setProgress] = useState("");
  const [failed, setFailed] = useState<string[]>([]);

  async function run(file: File) {
    setStatus("uploading");
    setFailed([]);
    let entries: Entry[];
    try {
      entries = entriesFromZip(await file.arrayBuffer());
    } catch {
      setStatus("error");
      setProgress("Le fichier n'est pas un zip valide.");
      return;
    }
    if (entries.length === 0) {
      setStatus("error");
      setProgress("Aucune photo trouvée dans le zip (dossiers rooms/, gallery/, hero/ attendus).");
      return;
    }
    const failures: string[] = [];
    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      setProgress(`Envoi vers R2 : ${i + 1}/${entries.length} — ${entry.key}`);
      const body = new FormData();
      body.set("file", new File([entry.blob], entry.key.split("/").pop() ?? "file", { type: entry.type }));
      body.set("key", entry.key);
      const res = await fetch("/api/admin/upload", { method: "POST", body });
      if (!res.ok) failures.push(entry.key);
    }
    setFailed(failures);
    setStatus("importing");
    setProgress("Création des chambres, de la galerie et des réglages…");
    try {
      const result = await importRealData();
      setStatus("done");
      setProgress(`Terminé : ${result.rooms} chambres et ${result.gallery} photos de galerie chargées. Le site affiche maintenant les données réelles.`);
    } catch {
      setStatus("error");
      setProgress("Les photos sont envoyées, mais la création des données a échoué. Réessayez l'import.");
    }
  }

  return (
    <div className="db-adm-panel grid gap-5" style={{ maxWidth: 820 }}>
      <div className="db-adm-panelhead"><span className="db-adm-num">↓</span><h2>Charger les données réelles du riad</h2></div>
      <p>
        Déposez le fichier <strong>photos-ready.zip</strong> : les photos et la vidéo hero partent dans R2, puis les
        chambres réelles (Razane, Sara, Kenza, Ghita, Chahrazad, Amira — prix en euros, petit-déjeuner inclus), la
        galerie et les réglages du site sont créés dans la base de données. Les anciennes chambres de démonstration
        sont désactivées. Tout reste modifiable ensuite dans le tableau de bord.
      </p>
      <div className="db-adm-steps">
        <p className="db-adm-step"><span className="db-adm-num">1</span> Choisissez le fichier <strong>photos-ready.zip</strong> ci-dessous.</p>
        <p className="db-adm-step"><span className="db-adm-num">2</span> Les photos et la vidéo hero partent dans R2, une par une.</p>
        <p className="db-adm-step"><span className="db-adm-num">3</span> Les chambres, la galerie et les réglages sont créés — tout reste modifiable ensuite.</p>
      </div>
      <label className="db-field">
        Fichier photos-ready.zip
        <input
          type="file"
          accept=".zip,application/zip"
          disabled={status === "uploading" || status === "importing"}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void run(file);
          }}
        />
      </label>
      {progress && <p className={status === "done" ? "db-adm-banner db-adm-banner--ok" : status === "error" ? "db-adm-banner db-adm-banner--err" : "db-adm-banner"} style={status !== "done" && status !== "error" ? { background: "#fdf6e3", color: "#5c4310" } : undefined}>{progress}</p>}
      {failed.length > 0 && (
        <div role="alert" className="db-adm-banner db-adm-banner--err">
          <p>{failed.length} fichier(s) non envoyés :</p>
          <ul className="mt-2 grid gap-1 text-sm">
            {failed.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
