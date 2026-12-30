"use client";

import { type ReactNode, useRef, useState } from "react";
import { type Lang, isRtlLang } from "@/lib/i18n";
import type { PhotoPlacement } from "@/lib/photo-orientation";
import { EditorialPhoto } from "./editorial-photo";
import { useHomeVideo } from "./home-video";
import styles from "./front-stories.module.css";

type Album = {
  count: number; label: string; title: string; href: string;
  frames: { number: number; src: string; alt: string; photo: PhotoPlacement }[];
};

export type FrontStory = {
  id: number; title: string; intro: string; href: string; date: string;
  author: string; place: string; cover: string; alt: string; photo: PhotoPlacement;
  video: string | null; album?: Album;
};

const copy: Record<Lang, [string, string, string, string, string]> = {
  sr: ["Prethodna priča", "Sledeća priča", "Čitaj priču", "Iz fotoreportaže", "Pogledaj album"],
  en: ["Previous story", "Next story", "Read story", "From the photo essay", "View album"],
  de: ["Vorheriger Beitrag", "Nächster Beitrag", "Beitrag lesen", "Aus der Fotoreportage", "Album ansehen"],
  fr: ["Récit précédent", "Récit suivant", "Lire le récit", "Extraits du photoreportage", "Voir l’album"],
  tr: ["Önceki hikâye", "Sonraki hikâye", "Hikâyeyi oku", "Foto röportajdan", "Albümü aç"],
  es: ["Historia anterior", "Historia siguiente", "Leer historia", "Del fotorreportaje", "Ver álbum"],
  el: ["Προηγούμενη ιστορία", "Επόμενη ιστορία", "Διάβασε την ιστορία", "Από το φωτορεπορτάζ", "Δες το άλμπουμ"],
  ar: ["القصة السابقة", "القصة التالية", "اقرأ القصة", "من التقرير المصوّر", "عرض الألبوم"],
};

const pad = (n: number) => String(n).padStart(2, "0");

function Chevron() {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
    <path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.65" />
  </svg>;
}

function Film({ album, lang }: { album: Album; lang: Lang }) {
  const [, , , heading, view] = copy[lang];
  return (
    <section className={styles.film} aria-label={album.title}>
      <div className={styles.subhead}>
        <h2>{heading}<span aria-hidden="true">.</span></h2>
        <a href={album.href} className={styles.link} title={album.title}>{view} · {album.count}</a>
      </div>
      <div className={styles.frames}>
        {album.frames.map(frame => (
          <a key={frame.number} href={album.href + "?frame=" + frame.number + "#kadar"}>
            <EditorialPhoto src={frame.src} alt={frame.alt} photo={frame.photo} loading="lazy" />
            <bdi>{pad(frame.number)}</bdi>
          </a>
        ))}
      </div>
    </section>
  );
}

function Cover({ story, lang }: { story: FrontStory; lang: Lang }) {
  const video = useHomeVideo(story.video, lang, story.title, story.id, story.cover);
  const { album } = story;
  return (
    <article className={styles.lead} data-playing={video.manual || undefined} data-front-story={story.id}>
      {(video.poster || video.frame) && <div className={styles.visual} ref={video.posterHost}>
        {video.poster && <EditorialPhoto src={video.poster} photo={video.poster === story.cover ? story.photo : undefined}
          alt={story.alt} onError={video.onPosterError} className={styles.cover} />}
        {video.frame}
      </div>}
      <div className={styles.words}>
        <div className={styles.cap}>{[story.place, story.date].filter(Boolean).join("  /  ")}</div>
        <h2><a href={story.href}>{story.title}</a></h2>
        {story.intro && <p>{story.intro}</p>}
        <div className={styles.actions}>
          <a className={styles.read} href={story.href}>{copy[lang][2]}</a>
          {album && <a className={styles.link} href={album.href} title={album.title}>
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
              <rect x="3" y="5" width="18" height="14" rx="1"/><circle cx="9" cy="10" r="2"/><path d="m3 17 5-4 4 3 4-5 5 5"/>
            </svg>
            {album.label}
          </a>}
          {video.trigger}
        </div>
      </div>
      {story.author && <div className={styles.author}>
        <bdi>{story.author}</bdi>{story.date && <span> · {story.date}</span>}
      </div>}
    </article>
  );
}

export function FirstRow({ lang, stories, title, children }: {
  lang: Lang; stories: FrontStory[]; title: ReactNode; children: ReactNode;
}) {
  const [selected, setIndex] = useState(0);
  const start = useRef<{x: number; y: number} | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const count = stories.length;
  const index = selected < count ? selected : 0;
  const story = stories[index];
  const [prev, next] = copy[lang];
  const turn = (by: number) => setIndex((index + by + count) % count);
  const following = stories[index + 1] || stories[0];

  return (
    <div className={styles.front} data-front-row="">
      <div className={styles.head}>
        {title}
        {count > 1 && <div className={styles.controls}>
          <button type="button" onClick={() => turn(-1)} aria-label={prev}><Chevron/></button>
          <span dir="ltr" aria-live="polite" aria-atomic="true">{pad(index + 1)} / {pad(count)}</span>
          <button type="button" onClick={() => turn(1)} aria-label={next}><Chevron/></button>
        </div>}
      </div>
      {story ? <>
        <div ref={top} className={styles.stage} tabIndex={-1}
          onTouchStart={event => {
            const t = event.touches[0];
            start.current = event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
          }}
          onTouchCancel={() => { start.current = null; }}
          onTouchEnd={event => {
            const origin = start.current;
            start.current = null;
            if (!origin || count <= 1 || event.touches.length) return;
            const t = event.changedTouches[0];
            const dx = t.clientX - origin.x;
            if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(t.clientY - origin.y) * 1.4) {
              turn((dx < 0) !== isRtlLang(lang) ? 1 : -1);
            }
          }}>
          <Cover key={story.id} lang={lang} story={story}/>
        </div>
        {count > 1 && <div className={styles.following}>
          <span>{count === 2 && lang === "sr" ? "Druga priča" : next}</span>
          <button type="button" onClick={() => {
            turn(1);
            top.current?.focus({ preventScroll: true });
            top.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
          }}>{following.title} <Chevron/></button>
        </div>}
        {story.album && <Film key={story.album.href} lang={lang} album={story.album} />}
      </> : children}
    </div>
  );
}
