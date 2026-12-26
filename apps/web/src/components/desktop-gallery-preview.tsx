"use client";

import { useState } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import styles from "./photo-sequence.module.css";
import type { HomepageGalleryPreview } from "@/lib/galleries";
import { withLang, type Lang } from "@/lib/i18n";
import { photoCaptions, photoFooter, sequenceHeader, usePhotoSequence } from "./photo-sequence";

const headings: Record<Lang, string> = {
  sr: "Galerije", en: "Galleries", tr: "Galeriler", fr: "Galeries",
  de: "Galerien", es: "Galerías", el: "Συλλογές φωτογραφιών", ar: "معارض الصور",
};

export function DesktopGalleryPreview({ galleries, lang }: { galleries: HomepageGalleryPreview[]; lang: Lang }) {
  const [failed, setFailed] = useState<string[]>([]);
  const items = galleries.flatMap(item => {
    if (!item.title?.trim() || !item.slug) return [];
    const photos = item.photos.filter(photo => photo.imageUrl && !failed.includes(photo.imageUrl));
    return photos.length ? [{ ...item, photos, href: withLang(`/galerije/${item.slug}`, lang) }] : [];
  });
  const sequence = usePhotoSequence(items.length, 0, 6000);
  if (!sequence.mounted) return null;

  const selected = items[sequence.index];
  return <section {...sequence.section} className={styles.block} dir={lang === "ar" ? "rtl" : "ltr"}
    aria-label={headings[lang]} data-gallery-preview data-active-id={selected.id}>
    {sequenceHeader(headings[lang], lang, sequence)}
    <a className={styles.photograph} href={selected.href} aria-label={`${selected.title}, ${selected.countLabel}`} data-size={selected.photos.length}>
      {selected.photos.map(({ imageUrl, photo, alt, caption }, i) => <span key={imageUrl} className={styles.cell}>
        <EditorialPhoto photo={photo} className={styles.photo} src={imageUrl}
          alt={alt || (i === 0 ? selected.title : "")} title={caption} loading="lazy" decoding="async"
          width={photo.width || 640} height={photo.height || 480}
          onError={() => setFailed(urls => [...urls, imageUrl])} />
      </span>)}
      <span className={styles.count}>{selected.countLabel}</span>
    </a>
    {photoCaptions(items, sequence.index, sequence.playing,
      photoFooter(lang, "archive", withLang("/galerije", lang), selected.dateLabel))}
  </section>;
}
