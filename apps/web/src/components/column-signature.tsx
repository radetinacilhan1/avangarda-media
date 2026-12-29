"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import { getLanguageDirection, withLang, type Lang } from "@/lib/i18n";
import { readerPageCopy } from "@/lib/reader-page-copy";
import type { SectionStory } from "@/lib/section-stories";
import styles from "./column-signature.module.css";

const copy = {
  sr: ["Svi autori", "Čitaj kolumnu", "Ostale kolumne", "Prethodna kolumna", "Sledeća kolumna"],
  en: ["All authors", "Read column", "More columns", "Previous column", "Next column"],
  tr: ["Tüm yazarlar", "Köşe yazısını oku", "Diğer köşe yazıları", "Önceki köşe yazısı", "Sonraki köşe yazısı"],
  fr: ["Tous les auteurs", "Lire la chronique", "Autres chroniques", "Chronique précédente", "Chronique suivante"],
  de: ["Alle Autoren", "Kolumne lesen", "Weitere Kolumnen", "Vorherige Kolumne", "Nächste Kolumne"],
  es: ["Todos los autores", "Leer columna", "Otras columnas", "Columna anterior", "Columna siguiente"],
  el: ["Όλοι οι συντάκτες", "Διάβασε τη στήλη", "Άλλες στήλες", "Προηγούμενη στήλη", "Επόμενη στήλη"],
  ar: ["جميع الكتّاب", "اقرأ العمود", "أعمدة أخرى", "العمود السابق", "العمود التالي"]
} satisfies Record<Lang, string[]>;

type Author = SectionStory["authors"][number];

function Arrow({ previous = false, open = false }: { previous?: boolean; open?: boolean }) {
  const size = open ? 17 : 19;
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <path d={open ? "M5 19 19 5M5 5h14v14" : previous ? "M21 12H3m7-7-7 7 7 7" : "M3 12h18m-7-7 7 7-7 7"} />
    </svg>
  );
}

function Portrait({ author, story, failed }: { author?: Author; story: SectionStory; failed: Set<string> }) {
  const portrait = author?.portrait && !failed.has(author.portrait);
  const src = portrait ? author.portrait : !failed.has(story.image) && story.image;
  if (!src && !author) return null;
  return (
    <div className={styles.portrait}>
      {src ? (
        <EditorialPhoto key={src} className={styles.cutout} src={src} alt={portrait ? author.name : story.alt}
          photo={portrait ? undefined : { rotation: story.photo?.rotation }}
          decoding="async" loading="eager" />
      ) : (
        <bdi className={styles.autograph} aria-hidden="true">{author.name}</bdi>
      )}
      <span className={styles.quote} aria-hidden="true">„</span>
    </div>
  );
}

function names(story: SectionStory) {
  return story.authors.map(author => author.name).filter(Boolean).join(" · ");
}

function ColumnRow({ story, failed }: { story: SectionStory; failed: Set<string> }) {
  const subtitle = [names(story), story.date].filter(Boolean).join(" · ");
  const src = [story.thumbnail, story.image].find(url => url && !failed.has(url));
  return (
    <article>
      <a className={styles.row} href={story.href}>
        {src && (
          <EditorialPhoto src={src} alt={story.alt} className={styles.cover} loading="lazy" decoding="async"
            photo={{ rotation: story.photo?.rotation }} />
        )}
        <div className={styles.rowText}>
          {subtitle && <small>{subtitle}</small>}
          <h3>{story.title}</h3>
        </div>
        <Arrow open />
      </a>
    </article>
  );
}

export function ColumnSignature({ stories, lang, title }: { stories: SectionStory[]; lang: Lang; title: string }) {
  const [authorId, setAuthorId] = useState("");
  const [storyId, setStoryId] = useState<number | null>(null);
  const allButton = useRef<HTMLButtonElement>(null);
  const featured = useRef<HTMLElement>(null);
  const section = useRef<HTMLElement>(null);
  const [failed, setFailed] = useState(new Set<string>());

  function imageFailed(image: HTMLImageElement) {
    const src = image.getAttribute("src");
    if (src) setFailed(known => known.has(src) ? known : new Set(known).add(src));
  }

  // A CDN error can precede hydration, before React receives image events.
  useEffect(() => {
    section.current?.querySelectorAll("img").forEach(image => {
      if (image.complete && !image.naturalWidth) imageFailed(image);
    });
  }, [stories]);
  const [all, read, others, previous, next] = copy[lang];
  const direction = getLanguageDirection(lang);
  const number = new Intl.NumberFormat(lang, { minimumIntegerDigits: 2, useGrouping: false });
  const authors = new Map<string, Author>();
  for (const story of stories) {
    for (const author of story.authors) {
      if (author.name && !authors.get(author.id)?.portrait) authors.set(author.id, author);
    }
  }

  const selected = authors.get(authorId);
  const columns = selected ? stories.filter(story => story.authors.some(author => author.id === selected.id)) : stories;
  const index = Math.max(0, columns.findIndex(story => story.id === storyId));
  const lead = columns[index];
  const portrait = selected || lead?.authors[0];

  function filter(id: string) {
    setAuthorId(id);
    setStoryId(null);
  }

  function step(delta: number) {
    if (columns.length < 2) return;
    setStoryId(columns[(index + delta + columns.length) % columns.length].id);
    if (featured.current && featured.current.getBoundingClientRect().top < 0) {
      featured.current.scrollIntoView({ block: "start" });
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
    if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
    if (event.key === "Escape" && selected) {
      filter("");
      allButton.current?.focus();
    } else if (columns.length > 1 && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      step((event.key === "ArrowRight") === (direction === "ltr") ? 1 : -1);
    }
  }

  return (
    <section ref={section} className={styles.signature} dir={direction} data-column-signature aria-label={title}
      onKeyDown={onKeyDown} onErrorCapture={event => {
        if (event.target instanceof HTMLImageElement) imageFailed(event.target);
      }}>
      <div className={styles.heading}>
        <h1>{title}<span aria-hidden="true">.</span></h1>
        {authors.size > 0 && (
          <div className={styles.authors} role="group" aria-label={all}>
            <button type="button" ref={allButton} aria-pressed={!selected} onClick={() => filter("")}>{all}</button>
            {Array.from(authors.values(), author => (
              <button type="button" key={author.id} aria-pressed={selected?.id === author.id} onClick={() => filter(author.id)}>
                {author.portrait && !failed.has(author.portrait) && (
                  <EditorialPhoto className={styles.avatar} src={author.portrait} alt="" width={31} height={31} decoding="async" />
                )}
                <bdi>{author.name}</bdi>
              </button>
            ))}
          </div>
        )}
      </div>
      {lead ? (
        <>
          <article className={styles.lead} ref={featured} data-active-id={lead.id} aria-live="polite" aria-atomic="true">
            <div className={styles.text}>
              {lead.authors.length > 0 && <span className={styles.label}>{names(lead)}</span>}
              <h2><a href={lead.href}>{lead.title}</a></h2>
              {lead.intro && <p>{lead.intro}</p>}
              <div className={styles.actions}>
                <a className={styles.read} href={lead.href}>{read}<Arrow open /></a>
                {lead.date && <small>{lead.date}</small>}
              </div>
            </div>
            <Portrait author={portrait} story={lead} failed={failed} />
          </article>
          {columns.length > 1 && (
            <>
              <div className={styles.subheading}>
                <h2 className={styles.label}>{others}</h2>
                <div className={styles.steps}>
                  <button type="button" aria-label={previous} onClick={() => step(-1)}><Arrow previous /></button>
                  <span dir="ltr">{number.format(index + 1)} / {number.format(columns.length)}</span>
                  <button type="button" aria-label={next} onClick={() => step(1)}><Arrow /></button>
                </div>
              </div>
              <div className={styles.archive}>
                {columns.map(story => story.id !== lead.id && <ColumnRow key={story.id} story={story} failed={failed} />)}
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <p>{readerPageCopy[lang].empty}</p>
          <a className={styles.read} href={withLang("/archive", lang)}>{readerPageCopy[lang].archive}<Arrow open /></a>
        </>
      )}
    </section>
  );
}
