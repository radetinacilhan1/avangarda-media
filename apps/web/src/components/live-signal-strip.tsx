"use client";

import { useEffect, useRef, useState } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import type { PhotoPlacement } from "@/lib/photo-orientation";
import type { Lang } from "@/lib/i18n";
import styles from "./live-signal-strip.module.css";

type LiveSignalItem = {
  id: number | string;
  href: string;
  label: string;
  text: string;
  imageUrl?: string;
  photo?: PhotoPlacement;
  tone?: "breaking" | "featured" | "trending" | null;
};

type LiveSignalStripProps = {
  lang?: Lang;
  label: string;
  items: LiveSignalItem[];
  ariaLabel?: string;
};

const copy: Record<Lang, string[]> = {
  sr: ["Prethodna vest", "Pauziraj traku", "Pokreni traku", "Sledeća vest", "Sve vesti"],
  en: ["Previous story", "Pause ticker", "Start ticker", "Next story", "All stories"],
  de: ["Vorige Meldung", "Laufband anhalten", "Laufband starten", "Nächste Meldung", "Alle Meldungen"],
  fr: ["Actualité précédente", "Suspendre le fil", "Démarrer le fil", "Actualité suivante", "Toutes les actualités"],
  es: ["Noticia anterior", "Pausar la cinta", "Iniciar la cinta", "Siguiente noticia", "Todas las noticias"],
  tr: ["Önceki haber", "Akışı duraklat", "Akışı başlat", "Sonraki haber", "Tüm haberler"],
  el: ["Προηγούμενη είδηση", "Παύση ροής", "Έναρξη ροής", "Επόμενη είδηση", "Όλες οι ειδήσεις"],
  ar: ["الخبر السابق", "إيقاف الشريط مؤقتًا", "تشغيل الشريط", "الخبر التالي", "كل الأخبار"],
};

export function LiveSignalStrip({ lang = "sr", label, items, ariaLabel = "Editorial signals" }: LiveSignalStripProps) {
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const [paused, setPaused] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [touching, setTouching] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [background, setBackground] = useState(false);
  const [copies, setCopies] = useState(2);
  const track = useRef<HTMLDivElement>(null);
  const all = useRef<HTMLButtonElement>(null);
  const animation = useRef<Animation | null>(null);
  const speed = useRef(58);
  const running = useRef(false);
  const visibleItems = items.filter(item => item.text.trim() && item.href.trim());
  const rtl = lang === "ar";
  const stopped = paused ?? reduced;
  const freeze = stopped || keyboard || expanded || touching || background;
  const words = copy[lang];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => setReduced(motion.matches);
    const visibility = () => { setBackground(document.hidden); setTouching(false); };
    change();
    visibility();
    motion.addEventListener("change", change);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      motion.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    running.current = !freeze;
    if (freeze) animation.current?.pause();
    else animation.current?.play();
  }, [freeze]);

  // Each group spans exactly one period. Animate independently of React and
  // preserve the pixel offset on reflow, including late fonts or a failed photo.
  useEffect(() => {
    const row = track.current;
    const group = row?.firstElementChild;
    const viewport = row?.parentElement;
    if (!row || !group || !viewport) return;
    let disposed = false;
    let previous = 0;
    const measure = () => {
      if (disposed) return;
      const width = group.getBoundingClientRect().width;
      if (!width) return;
      setCopies(Math.max(2, Math.ceil(viewport.clientWidth / width) + 1));
      const velocity = viewport.clientWidth < 550 ? 38 : 58;
      if (previous === width && speed.current === velocity) return;
      const offset = (Number(animation.current?.currentTime || 0) * speed.current / 1000) % (previous || width);
      animation.current?.cancel();
      previous = width;
      speed.current = velocity;
      const distance = (rtl ? 1 : -1) * width;
      const effect = row.animate([
        { transform: "translate3d(0,0,0)" },
        { transform: "translate3d(" + distance + "px,0,0)" },
      ], { duration: width / velocity * 1000, iterations: Infinity, easing: "linear" });
      effect.currentTime = (offset % width) * 1000 / velocity;
      if (!running.current) effect.pause();
      animation.current = effect;
    };
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    observer.observe(viewport);
    measure();
    document.fonts.ready.then(measure);
    return () => {
      disposed = true;
      observer.disconnect();
      animation.current?.cancel();
      animation.current = null;
    };
  }, [rtl, items]);

  function seek(delta: number, index?: number) {
    const group = track.current?.firstElementChild;
    const effect = animation.current;
    if (!group || !effect) return;
    const box = group.getBoundingClientRect();
    if (!box.width) return;
    const starts = Array.from(group.children, child => {
      const bounds = child.getBoundingClientRect();
      return rtl ? box.right - bounds.right : bounds.left - box.left;
    });
    const offset = (Number(effect.currentTime || 0) * speed.current / 1000) % box.width;
    let target = index === undefined ? undefined : starts[index];
    if (target === undefined) {
      const current = starts.reduce((pos, x, i) => x <= offset + 1 ? i : pos, 0);
      target = starts[(current + delta + starts.length) % starts.length];
    }
    effect.currentTime = target * 1000 / speed.current;
  }

  if (!visibleItems.length) return null;
  return (
    <section className={`live-strip ${styles.strip}`} aria-label={ariaLabel} dir={rtl ? "rtl" : "ltr"}
      data-paused={freeze} onKeyDown={event => {
        if (event.key === "Escape" && expanded) { setExpanded(false); all.current?.focus(); }
      }}>
      <div className={styles.bar}>
        <span className={styles.label}><span className={styles.wave} aria-hidden="true">
          {[6, 14, 21, 11, 16, 7].map((height, i) => <i key={i} style={{ height, animationDelay: -i / 8 + "s" }} />)}
        </span>{label}</span>
        <div className={styles.window} aria-hidden={expanded || undefined}
          onPointerDown={event => { if (event.pointerType === "touch") setTouching(true); }}
          onPointerUp={() => setTouching(false)} onPointerCancel={() => setTouching(false)}
          onPointerLeave={event => { if (event.pointerType === "touch") setTouching(false); }}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setKeyboard(false); }}>
          <div ref={track} className={`live-strip__track ${styles.row}`}>
            {Array.from({ length: copies }, (_, group) => (
              <div key={group} className="live-strip__group" aria-hidden={group > 0}>
                {visibleItems.map((item, index) => (
                  <a key={item.id} href={item.href} className={styles.link} data-tone={item.tone}
                    tabIndex={group || expanded ? -1 : undefined}
                    onFocus={event => {
                      if (!group && event.currentTarget.matches(":focus-visible")) {
                        setKeyboard(true);
                        animation.current?.pause();
                        seek(0, index);
                      }
                    }}>
                    <b>{item.label}</b>
                    {item.imageUrl && !failedImages.has(item.imageUrl) && (
                      <span className={styles.thumbnail} aria-hidden="true">
                        <EditorialPhoto photo={item.photo} className={styles.image} src={item.imageUrl}
                          alt="" width={28} height={28} loading="lazy" decoding="async" draggable={false}
                          onError={() => setFailedImages(failed => new Set(failed).add(item.imageUrl!))} />
                      </span>
                    )}
                    <span>{item.text}</span>
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className={styles.buttons}>
          <button type="button" aria-label={words[0]} onClick={() => seek(-1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
          </button>
          <button type="button" aria-label={words[stopped ? 2 : 1]} aria-pressed={stopped}
            onClick={() => { setPaused(!stopped); setExpanded(false); }}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={stopped ? "M7 4 20 12 7 20Z" : "M8 5v14M16 5v14"}/></svg>
          </button>
          <button type="button" aria-label={words[3]} onClick={() => seek(1)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
          </button>
          <button ref={all} type="button" aria-expanded={expanded} aria-label={words[4]}
            onClick={() => setExpanded(value => !value)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 9 7 7 7-7"/></svg>
          </button>
        </div>
      </div>
      {expanded && <ul className={styles.list}>
        {visibleItems.map(item => <li key={item.id}><a href={item.href}><b>{item.label}</b> {item.text}</a></li>)}
      </ul>}
    </section>
  );
}
