"use client";

import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import styles from "./photo-sequence.module.css";

const labels: Record<Lang, { prev: string; next: string; pause: string; resume: string; read: string; archive: string }> = {
  sr: { prev: "Nazad", next: "Napred", pause: "Pauziraj", resume: "Nastavi", read: "Pročitaj priču", archive: "Sve galerije" },
  en: { prev: "Previous", next: "Next", pause: "Pause", resume: "Resume", read: "Read the story", archive: "All galleries" },
  tr: { prev: "Önceki", next: "Sonraki", pause: "Duraklat", resume: "Sürdür", read: "Hikâyeyi oku", archive: "Tüm galeriler" },
  fr: { prev: "Précédent", next: "Suivant", pause: "Suspendre", resume: "Reprendre", read: "Lire le récit", archive: "Toutes les galeries" },
  de: { prev: "Zurück", next: "Weiter", pause: "Pausieren", resume: "Fortsetzen", read: "Geschichte lesen", archive: "Alle Galerien" },
  es: { prev: "Anterior", next: "Siguiente", pause: "Pausar", resume: "Reanudar", read: "Leer la historia", archive: "Todas las galerías" },
  el: { prev: "Προηγούμενο", next: "Επόμενο", pause: "Παύση", resume: "Συνέχιση", read: "Διάβασε την ιστορία", archive: "Όλες οι συλλογές" },
  ar: { prev: "السابق", next: "التالي", pause: "إيقاف مؤقت", resume: "متابعة", read: "اقرأ القصة", archive: "كل المعارض" },
};

export const folio = (n: number) => String(n).padStart(2, "0");

function arrow(kind: "next" | "previous" | "jump") {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
    strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
    <path d={kind === "jump" ? "M5 19 19 5M5 5h14v14" : kind === "previous" ? "M20 12H4m7 7-7-7 7-7" : "M4 12h16M13 5l7 7-7 7"} />
  </svg>;
}

/** No photo markup on phones, no timers offscreen or in background tabs. */
export function usePhotoSequence(count: number, initial: number, delay: number) {
  const ref = useRef<HTMLElement>(null);
  const [desktop, setDesktop] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(initial);
  const index = Math.min(active, Math.max(count - 1, 0));
  const playing = desktop && visible && foreground && !paused && !reduced && !hovered && !focused && count > 1;

  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1101px)");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setDesktop(wide.matches); setReduced(motion.matches); setForeground(document.visibilityState === "visible");
      if (!wide.matches) { setHovered(false); setFocused(false); }
    };
    update();
    wide.addEventListener("change", update);
    motion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    return () => { wide.removeEventListener("change", update); motion.removeEventListener("change", update); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    setVisible(false);
    if (!desktop || !count || !ref.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.12 });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [desktop, count]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setActive(value => (Math.min(value, count - 1) + 1) % count), delay);
    return () => window.clearInterval(timer);
  }, [playing, count, delay]);

  const select = (target: number) => {
    setActive((target + count) % count);
    setPaused(true);
  };

  return {
    mounted: desktop && count > 0, count, index, select, reduced, paused, playing,
    toggle: () => setPaused(value => !value),
    section: {
      ref,
      "data-playing": playing,
      "data-reduced": reduced,
      onPointerEnter: () => setHovered(true),
      onPointerLeave: () => setHovered(false),
      onFocusCapture: () => setFocused(true),
      onBlurCapture: (event: FocusEvent<HTMLElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      },
    },
  };
}

export function sequenceHeader(heading: string, lang: Lang, sequence: ReturnType<typeof usePhotoSequence>) {
  const { count, index, reduced, paused, select, toggle } = sequence;
  const ui = labels[lang];
  return <header className={styles.header}>
    <h2>{heading}</h2>
    <div className={styles.steps}>
      <bdi dir="ltr">{folio(index + 1)} <i>/</i> {folio(count)}</bdi>
      {count > 1 && !reduced ? <button type="button" className={styles.pause} onClick={toggle}
        aria-label={`${paused ? ui.resume : ui.pause}, ${heading}`} aria-pressed={paused}>
        <span aria-hidden="true">{paused ? "▶" : "Ⅱ"}</span>
      </button> : null}
      {count > 1 ? <button type="button" className={styles.previous} onClick={() => select(index - 1)}
        aria-label={`${ui.prev}, ${heading}`}>{arrow("previous")}</button> : null}
      {count > 1 ? <button type="button" className={styles.next} onClick={() => select(index + 1)}
        aria-label={`${ui.next}, ${heading}`}>{arrow("next")}</button> : null}
    </div>
  </header>;
}

// Reserve the tallest caption without exposing inactive links to keyboard users.
export function photoCaptions(items: { id: number | string; title: string; href: string }[], index: number, playing: boolean, footer?: ReactNode) {
  return <div className={styles.captions} aria-live={playing ? "off" : "polite"} aria-atomic="true">
    {items.map((item, i) => <div key={item.id} className={styles.slide} data-active={i === index}>
      <a className={styles.caption} data-active={i === index}
        aria-hidden={i !== index} tabIndex={i === index ? undefined : -1} href={item.href}>
        <h3>{item.title}</h3>{arrow("jump")}
      </a>
      {i === index && footer}
    </div>)}
  </div>;
}

export function photoFooter(lang: Lang, action: "read" | "archive", href: string, detail?: string) {
  return <div className={styles.footer}>
    <a href={href}>{labels[lang][action]}{arrow("next")}</a>
    {detail ? <span className={styles.mini}>{detail}</span> : null}
  </div>;
}
