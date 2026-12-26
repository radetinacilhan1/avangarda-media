"use client";

import { useRef, useState } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import type { RailAuthor, RailStory } from "@/lib/homepage-rail";
import { withLang, type Lang } from "@/lib/i18n";
import styles from "./homepage-sidebar.module.css";

const copy = {
  sr: ["Prethodni autor", "Sledeći autor", "Svi autori", "Autor"],
  en: ["Previous author", "Next author", "All authors", "Author"],
  tr: ["Önceki yazar", "Sonraki yazar", "Tüm yazarlar", "Yazar"],
  fr: ["Auteur précédent", "Auteur suivant", "Tous les auteurs", "Auteur"],
  de: ["Vorheriger Autor", "Nächster Autor", "Alle Autoren", "Autor"],
  es: ["Autor anterior", "Siguiente autor", "Todos los autores", "Autor"],
  el: ["Προηγούμενος συντάκτης", "Επόμενος συντάκτης", "Όλοι οι συντάκτες", "Συντάκτης"],
  ar: ["الكاتب السابق", "الكاتب التالي", "جميع الكتّاب", "كاتب"],
};

export function CurrentCover({ src, alt, caption, photo }: NonNullable<RailStory["cover"]>) {
  const [failed, setFailed] = useState(false);
  if (failed || !src) return null;
  return (
    <span className={styles.frame}>
      <EditorialPhoto photo={{ rotation: photo.rotation }} className={styles.art} src={src} width={176} height={176}
        alt={alt} title={caption} decoding="async" loading="lazy" onError={() => setFailed(true)} />
    </span>
  );
}

function Arrow({ jump = false }: { jump?: boolean }) {
  return (
    <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor"
      strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={jump ? "M5 19 19 5M5 5h14v14" : "M4 12h16M13 5l7 7-7 7"} />
    </svg>
  );
}

function Portrait({ person, small = false }: { person: RailAuthor; small?: boolean }) {
  const [failed, setFailed] = useState(false);
  const src = small ? person.portrait?.thumbnail : person.portrait?.src;
  return (
    <span className={small ? styles.avatar : styles.portrait}>
      {src && !failed ? (
        <EditorialPhoto src={src} alt={small ? "" : person.portrait?.alt || ""} decoding="async"
          srcSet={small ? undefined : person.portrait?.srcSet}
          sizes={!small && person.portrait?.srcSet ? "(max-width: 1100px) 96vw, 340px" : undefined}
          loading="lazy" draggable={false} onError={() => setFailed(true)} />
      ) : <span aria-hidden="true">{person.initials}</span>}
    </span>
  );
}

export function AuthorPortraits({ lang, label, authors }: { lang: Lang; label: string; authors: RailAuthor[] }) {
  const [slug, setSlug] = useState("");
  const start = useRef<{ x: number; y: number } | null>(null);
  const strip = useRef<HTMLDivElement>(null);
  const swipe = useRef(false);
  const index = Math.max(0, authors.findIndex(a => a.slug === slug));
  const person = authors[index];
  const [previous, next, all, fallbackRole] = copy[lang];
  const number = new Intl.NumberFormat(lang, { minimumIntegerDigits: 2, useGrouping: false });

  function choose(position: number) {
    const target = (position + authors.length) % authors.length;
    setSlug(authors[target].slug);
    const list = strip.current;
    const button = list?.children[target];
    if (!list || !button) return;
    const a = list.getBoundingClientRect(), b = button.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) {
      list.scrollBy({ left: (b.left + b.right - a.left - a.right) / 2 });
    }
  }

  return (
    <section className={styles.authors} data-home-authors aria-label={label}>
      <div className={styles.heading}>
        <h2 className={styles.head}>{label}</h2>
        {authors.length > 1 && (
          <div className={styles.steps}>
            <span aria-hidden="true" dir="ltr">{number.format(index + 1)} / {number.format(authors.length)}</span>
            <button type="button" aria-label={previous} onClick={() => choose(index - 1)}><Arrow /></button>
            <button type="button" aria-label={next} onClick={() => choose(index + 1)}><Arrow /></button>
          </div>
        )}
      </div>
      <div aria-live="polite" aria-atomic="true"
        onTouchStart={event => {
          swipe.current = false;
          const point = event.touches[0];
          start.current = event.touches.length === 1 ? { x: point.clientX, y: point.clientY } : null;
        }}
        onTouchCancel={() => { start.current = null; }}
        onTouchEnd={event => {
          const from = start.current;
          start.current = null;
          if (!from || authors.length < 2) return;
          const dx = event.changedTouches[0].clientX - from.x;
          const dy = event.changedTouches[0].clientY - from.y;
          if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
          swipe.current = true;
          choose(index + Math.sign(dx) * (lang === "ar" ? 1 : -1));
        }}
        onPointerDown={() => { swipe.current = false; }}
        onClickCapture={event => { if (swipe.current && event.detail) event.preventDefault(); swipe.current = false; }}
      >
        <a className={styles.profile} href={person.profileHref}>
          <Portrait key={person.slug} person={person} />
          <span className={styles.signature}><bdi>{person.name}</bdi><Arrow jump /></span>
        </a>
        <p>{person.role || fallbackRole}</p>
        {person.posts.map(post => <a className={styles.story} key={post.id} href={withLang("/a/" + post.slug, lang)}>{post.title}</a>)}
      </div>
      <div className={styles.others}>
        <div ref={strip} className={styles.strip}>
          {authors.map((item, i) => (
            <button key={item.slug} aria-label={item.name} type="button" aria-pressed={i === index} onClick={() => choose(i)}>
              <Portrait person={item} small />
            </button>
          ))}
        </div>
        <a href={withLang("/o-nama#ljudi", lang)}>{all}<Arrow jump /></a>
      </div>
    </section>
  );
}
