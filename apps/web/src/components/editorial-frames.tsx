"use client";

import { useState } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import styles from "./photo-sequence.module.css";
import type { Lang } from "@/lib/i18n";
import type { MagazineStory } from "./editorial-magazine";
import { folio, photoCaptions, sequenceHeader, usePhotoSequence } from "./photo-sequence";

export type FrameStory = MagazineStory;

const copy: Record<Lang, { heading: string; select: string }> = {
  sr: { heading: "Priče u kadru", select: "Prikaži priču" },
  en: { heading: "Stories in focus", select: "Show story" },
  tr: { heading: "Kadrajda hikâyeler", select: "Hikâyeyi göster" },
  fr: { heading: "Les récits en images", select: "Afficher le récit" },
  de: { heading: "Geschichten im Bild", select: "Geschichte anzeigen" },
  es: { heading: "Historias en imágenes", select: "Mostrar historia" },
  el: { heading: "Ιστορίες σε εικόνες", select: "Προβολή ιστορίας" },
  ar: { heading: "قصص في الصورة", select: "عرض القصة" },
};

export function EditorialFrames({ stories, lang }: { stories: FrameStory[]; lang: Lang }) {
  const [failed, setFailed] = useState<string[]>([]);
  const frames = stories.filter(item => item.title?.trim() && item.href && item.imageUrl && !failed.includes(item.imageUrl)).slice(0, 3);
  const sequence = usePhotoSequence(frames.length, 2, 9000);
  if (!sequence.mounted) return null;

  const ui = copy[lang];
  return <section {...sequence.section} className={styles.block} dir={lang === "ar" ? "rtl" : "ltr"}
    aria-label={ui.heading} data-frames data-active-id={frames[sequence.index].id}>
    {sequenceHeader(ui.heading, lang, sequence)}
    <div className={styles.split}>
      {frames.map((item, index) => <button key={item.id} type="button" className={styles.frame}
        data-active={sequence.index === index} aria-pressed={sequence.index === index}
        aria-label={`${ui.select}: ${item.title}`} onClick={() => sequence.select(index)}>
        <EditorialPhoto photo={item.photo} className={styles.photo} src={item.imageUrl}
          alt={item.alt || ""} title={item.caption} loading="lazy" decoding="async" onError={() => setFailed(urls => [...urls, item.imageUrl])} />
        <span className={styles.number} aria-hidden="true" dir="ltr">{folio(index + 1)}</span>
      </button>)}
    </div>
    {photoCaptions(frames, sequence.index, sequence.playing)}
  </section>;
}
