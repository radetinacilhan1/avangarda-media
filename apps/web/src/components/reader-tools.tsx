"use client";

import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import styles from "./article-navigation.module.css";

const labels = {
  sr: ["Smanji tekst", "Povećaj tekst", "Podeli", "Veza je kopirana", "Napredak čitanja"],
  en: ["Decrease text size", "Increase text size", "Share", "Link copied", "Reading progress"],
  tr: ["Yazıyı küçült", "Yazıyı büyüt", "Paylaş", "Bağlantı kopyalandı", "Okuma ilerlemesi"],
  fr: ["Réduire le texte", "Agrandir le texte", "Partager", "Lien copié", "Progression de lecture"],
  de: ["Schrift verkleinern", "Schrift vergrößern", "Teilen", "Link kopiert", "Lesefortschritt"],
  es: ["Reducir el texto", "Ampliar el texto", "Compartir", "Enlace copiado", "Progreso de lectura"],
  el: ["Μείωση μεγέθους", "Αύξηση μεγέθους", "Κοινοποίηση", "Ο σύνδεσμος αντιγράφηκε", "Πρόοδος ανάγνωσης"],
  ar: ["تصغير النص", "تكبير النص", "مشاركة", "تم نسخ الرابط", "تقدّم القراءة"],
};
type Props = { lang: Lang; home: string; back: string; comments: string; url: string; title: string };

export function ReaderTools({ lang, home, back, comments, url, title }: Props) {
  const [less, more, share, copied, progress] = labels[lang];
  const [delta, setDelta] = useState(0);
  const [message, setMessage] = useState<"copied" | "manual" | null>(null);
  const indicator = useRef<HTMLProgressElement>(null);

  useEffect(() => {
    const flow = document.getElementById("article-flow");
    if (!flow) return;
    flow.style.setProperty("--reader-size", delta + "px");
    const tick = () => {
      const rect = flow.getBoundingClientRect();
      // Measure the prose and its CTA, independent of comments or sidebar height.
      if (indicator.current) indicator.current.value = Math.min(1, Math.max(0, (innerHeight - rect.top) / Math.max(1, rect.height)));
    };
    tick();
    const observer = new ResizeObserver(tick);
    observer.observe(flow);
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    return () => {
      window.removeEventListener("scroll", tick);
      window.removeEventListener("resize", tick);
      observer.disconnect();
      flow.style.removeProperty("--reader-size");
    };
  }, [delta, url]);

  useEffect(() => {
    if (message !== "copied") return;
    const timer = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function onShare() {
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; }
      catch (error) { if (error instanceof Error && error.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(url); setMessage("copied"); }
    catch { setMessage("manual"); }
  }

  return <>
    <progress className={styles.progress} ref={indicator} max="1" value={0} aria-label={progress} />
    <div className={styles.tools}>
      <a className={styles.back} href={home}><span aria-hidden="true">←</span>{back}</a>
      <button type="button" aria-label={less} disabled={delta <= -4} onClick={() => setDelta(delta - 2)}>A−</button>
      <button type="button" aria-label={more} disabled={delta >= 10} onClick={() => setDelta(delta + 2)}>A+</button>
      <a href="#comments">{comments} <span aria-hidden="true">⌄</span></a>
      <button type="button" aria-label={share} onClick={onShare}>
        <b>{share}</b><span aria-hidden="true">↗</span>
      </button>
    </div>
    <div role="status" className={styles.status}>
      {message === "copied" && copied}
      {message === "manual" && <input readOnly aria-label={share} value={url} onFocus={e => e.currentTarget.select()} />}
    </div>
  </>;
}
