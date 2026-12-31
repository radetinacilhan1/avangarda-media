"use client";

import { useRef, useState, type FormEvent } from "react";

import { getFactCheckCopy } from "@/lib/fact-check-copy";
import { FACT_SCREENSHOT_MAX_BYTES, validateFactSubmission } from "@/lib/fact-check-submission";
import type { Lang } from "@/lib/i18n";
import styles from "./fact-check-desk.module.css";

const removeAttachment: Record<Lang, string> = {
  sr: "Ukloni prilog", en: "Remove attachment", tr: "Eki kaldır", fr: "Retirer la pièce jointe",
  de: "Anhang entfernen", es: "Quitar adjunto", el: "Αφαίρεση συνημμένου", ar: "إزالة المرفق",
};

function validAttachment(file: File) {
  return file.size > 0 && file.size <= FACT_SCREENSHOT_MAX_BYTES && ["image/png", "image/jpeg", "image/webp"].includes(file.type);
}

function fileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result.split(",", 2)[1] || "") : reject(new Error("INVALID_ATTACHMENT"));
    reader.onerror = reader.onabort = () => reject(new Error("INVALID_ATTACHMENT"));
    reader.readAsDataURL(file);
  });
}

export function FactCheckSubmissionForm({ lang }: { lang: Lang }) {
  const copy = getFactCheckCopy(lang);
  const fileInput = useRef<HTMLInputElement>(null);
  const inFlight = useRef(false);
  const [sending, setSending] = useState(false);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function updateFile(file?: File) {
    setFileName(file?.name ?? "");
    setError(file && !validAttachment(file) ? copy.fileError : "");
    setMessage("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const fields = validateFactSubmission({
      lang, claim: values.get("claim"), sourceUrl: values.get("sourceUrl"),
      contact: values.get("contact"), website: values.get("website"),
    });
    const file = fileInput.current?.files?.[0];
    setMessage("");
    if (!fields || !form.checkValidity()) {
      setError(copy.invalid);
      form.querySelector<HTMLElement>(":invalid")?.focus();
      return;
    }
    if (file && !validAttachment(file)) {
      setError(copy.fileError);
      fileInput.current?.focus();
      return;
    }

    // Synchronous guard also covers the time spent reading the optional attachment.
    inFlight.current = true;
    setSending(true);
    setError("");
    try {
      const screenshot = file && { name: file.name, mimeType: file.type, base64: await fileAsBase64(file) };
      const response = await fetch("/api/fact-check-submissions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, screenshot }),
      });
      if (response.status === 429) throw new Error("RATE_LIMITED");
      const payload = await response.json().catch(() => null);
      if (!response.ok || payload?.data?.received !== true) throw new Error(payload?.error || "SUBMISSION_FAILED");
      form.reset();
      setFileName("");
      setMessage(copy.success);
    } catch (failure) {
      const code = failure instanceof Error ? failure.message : "";
      setError(code === "INVALID_ATTACHMENT" ? copy.fileError : code === "INVALID_SUBMISSION" ? copy.invalid : code === "RATE_LIMITED" ? copy.rateLimited : copy.failed);
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  const optional = <em>({copy.optional})</em>;
  return <form id="report" className={styles.form} onSubmit={submit} onInput={() => setMessage("")}
    method="post" action="/api/fact-check-submissions" autoComplete="off" noValidate aria-busy={sending}
    aria-describedby="fact-privacy fact-error">
    <label className={styles.field}>{copy.claim} <span aria-hidden="true">*</span>
      <textarea name="claim" required minLength={12} maxLength={6000} rows={4} disabled={sending} />
    </label>
    <label className={styles.field}>{copy.source} {optional}
      <input name="sourceUrl" type="url" maxLength={2000} dir="ltr" placeholder="https://" disabled={sending} />
    </label>
    <div className={styles.field}>
      <label htmlFor="fact-file">{copy.screenshot} {optional}</label>
      <div className={styles.upload}>
        <svg aria-hidden="true" width={17} height={17} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6">
          <path d="M4 12h16M12 4v16" />
        </svg>
        <bdi aria-hidden="true">{fileName || "PNG / JPEG / WebP · 2 MB"}</bdi>
        <input id="fact-file" name="screenshot" type="file" accept="image/png,image/jpeg,image/webp" disabled={sending}
          ref={fileInput} onChange={event => updateFile(event.currentTarget.files?.[0])} />
      </div>
      {fileName && <button className={styles.remove} type="button" disabled={sending} onClick={() => {
        if (fileInput.current) {
          fileInput.current.value = "";
          fileInput.current.focus();
        }
        updateFile();
      }}>{removeAttachment[lang]}</button>}
    </div>
    <label className={styles.field}>{copy.contact} {optional}
      <input name="contact" maxLength={240} disabled={sending} aria-describedby="fact-privacy" />
    </label>
    <div className={styles.trap} aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
    <p className={styles.privacy} id="fact-privacy">{copy.privacy}</p>
    <p role="alert" className={styles.error} id="fact-error">{error}</p>
    <button type="submit" className={styles.primary} disabled={sending}>
      {sending ? copy.sending : copy.send}
      <svg aria-hidden="true" width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M3 12h18m-7-7 7 7-7 7" />
      </svg>
    </button>
    <p role="status" className={styles.success}>{message}</p>
  </form>;
}
