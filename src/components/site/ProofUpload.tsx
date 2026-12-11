"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { FileCheck, Upload } from "lucide-react";

const MAX = 8 * 1024 * 1024;

/** Phone photos are shrunk in the browser (≤1800 px, JPEG 0.82): a 4 MB photo becomes ~300 KB, still readable. */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 600_000) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, ".jpg"), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  }
}

export function ProofUpload({ bookingId, token, sent }: { bookingId: string; token: string; sent: { name: string; at: string } | null }) {
  const t = useTranslations("reservation");
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function send() {
    if (!file) return;
    setState("sending");
    setError("");
    const small = await shrink(file);
    if (small.size > MAX) {
      setState("error");
      setError(t("err.size"));
      return;
    }
    const body = new FormData();
    body.set("token", token);
    body.set("file", small);
    const res = await fetch(`/api/reservation/${bookingId}/proof`, { method: "POST", body }).catch(() => null);
    if (!res?.ok) {
      const code = res ? ((await res.json().catch(() => ({}))) as { error?: string }).error : "network";
      setState("error");
      setError(t.has(`err.${code}`) ? t(`err.${code}`) : t("err.generic"));
      return;
    }
    setState("done");
    setFile(null);
    router.refresh();
  }

  return (
    <div className="rv-proof">
      {sent && state !== "done" && (
        <p className="rv-sent">
          <FileCheck aria-hidden="true" size={20} strokeWidth={1.5} />
          {t("proofSent", { name: sent.name })}
        </p>
      )}
      {state === "done" ? (
        <p className="rv-sent" role="status">
          <FileCheck aria-hidden="true" size={20} strokeWidth={1.5} />
          {t("proofThanks")}
        </p>
      ) : (
        <>
          <p className="rv-hint">{sent ? t("proofReplace") : t("proofHint")}</p>
          <label className="rv-drop">
            <input
              ref={input}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
              className="sr-only"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setState("idle");
                setError("");
              }}
            />
            <Upload aria-hidden="true" size={22} strokeWidth={1.5} />
            <span>{file ? file.name : t("proofPick")}</span>
          </label>
          {error && <p className="rv-error" role="alert">{error}</p>}
          <button type="button" className="db-btn db-btn--main rv-send" disabled={!file || state === "sending"} onClick={send}>
            {state === "sending" ? t("proofSending") : t("proofSend")}
          </button>
        </>
      )}
    </div>
  );
}
