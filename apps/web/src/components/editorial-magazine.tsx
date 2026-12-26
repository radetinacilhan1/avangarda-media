"use client";

import { useState } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import styles from "./photo-sequence.module.css";
import type { Lang } from "@/lib/i18n";
import type { PhotoPlacement } from "@/lib/photo-orientation";
import { folio, photoFooter, sequenceHeader, usePhotoSequence } from "./photo-sequence";

export type MagazineStory = {
  id: number;
  title: string;
  href: string;
  imageUrl: string;
  alt?: string;
  caption?: string;
  photo?: PhotoPlacement;
  sectionLabel?: string;
  dateLabel?: string;
  readingLabel?: string;
};

const headings: Record<Lang, string> = {
  sr: "Magazin", en: "Magazine", tr: "Dergi", fr: "Magazine", de: "Magazin", es: "Revista", el: "Περιοδικό", ar: "مجلة",
};

export function EditorialMagazine({ stories, lang }: { stories: MagazineStory[]; lang: Lang }) {
  const [failed, setFailed] = useState<string[]>([]);
  const pages = stories.filter(item => item.title?.trim() && item.href && item.imageUrl && !failed.includes(item.imageUrl)).slice(0, 3);
  const sequence = usePhotoSequence(pages.length, 1, 9000);
  if (!sequence.mounted) return null;

  const story = pages[sequence.index];
  const meta = [story.sectionLabel, story.dateLabel].filter(Boolean).join(" · ");
  return <section {...sequence.section} className={styles.block} dir={lang === "ar" ? "rtl" : "ltr"}
    aria-label={`Avangarda ${headings[lang]}`} data-magazine data-active-id={story.id}>
    {sequenceHeader(headings[lang], lang, sequence)}
    <a href={story.href} className={styles.cover} aria-live={sequence.playing ? "off" : "polite"} aria-atomic="true">
      <span className={styles.folio} aria-hidden="true" dir="ltr">
        <strong>Avangarda</strong>
        <span>{folio(sequence.index + 1)} / {folio(pages.length)}</span>
      </span>
      <div className={styles.paper}>
        <EditorialPhoto key={story.id} photo={story.photo} className={styles.photo} src={story.imageUrl}
          alt={story.alt || ""} title={story.caption} loading="lazy" decoding="async" onError={() => setFailed(urls => [...urls, story.imageUrl])} />
        <div className={styles.title}>
          {meta && <span className={styles.mini}>{meta}</span>}
          <h3>{story.title}</h3>
        </div>
      </div>
    </a>
    {photoFooter(lang, "read", story.href, story.readingLabel)}
  </section>;
}
