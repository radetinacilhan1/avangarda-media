"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { getLanguageDirection, withLang, type Lang } from "@/lib/i18n";
import { readerPageCopy } from "@/lib/reader-page-copy";
import type { SectionStory } from "@/lib/section-stories";
import { getYouTubeThumbnailUrl, getYouTubeWatchUrl } from "@/lib/video";
import { EditorialPhoto } from "./editorial-photo";
import { InterviewPlayer } from "./interview-player";
import styles from "./interview-cinema.module.css";

const copy = {
  sr: {
    interview: "Intervju", previous: "Prethodni intervju", next: "Sledeći intervju", selected: "Izabrano",
    read: "Otvori ceo intervju", video: "Video intervju", allow: "Dozvoli YouTube i pusti snimak",
    play: "Pusti snimak", close: "Zatvori snimak", unavailable: "Snimak nije dostupan u plejeru",
  },
  en: {
    interview: "Interview", previous: "Previous interview", next: "Next interview", selected: "Selected",
    read: "Open full interview", video: "Video interview", allow: "Allow YouTube and play",
    play: "Play video", close: "Close video", unavailable: "Video unavailable in the player",
  },
  tr: {
    interview: "Röportaj", previous: "Önceki röportaj", next: "Sonraki röportaj", selected: "Seçili",
    read: "Röportajın tamamını aç", video: "Video röportaj", allow: "YouTube’a izin ver ve oynat",
    play: "Videoyu oynat", close: "Videoyu kapat", unavailable: "Video burada oynatılamıyor",
  },
  fr: {
    interview: "Entretien", previous: "Entretien précédent", next: "Entretien suivant", selected: "Sélectionné",
    read: "Lire l’entretien complet", video: "Entretien vidéo", allow: "Autoriser YouTube et lire la vidéo",
    play: "Lire la vidéo", close: "Fermer la vidéo", unavailable: "Vidéo indisponible dans le lecteur",
  },
  de: {
    interview: "Interview", previous: "Vorheriges Interview", next: "Nächstes Interview", selected: "Ausgewählt",
    read: "Zum vollständigen Interview", video: "Video-Interview", allow: "YouTube erlauben und abspielen",
    play: "Video abspielen", close: "Video schließen", unavailable: "Video im Player nicht verfügbar",
  },
  es: {
    interview: "Entrevista", previous: "Entrevista anterior", next: "Entrevista siguiente", selected: "Seleccionada",
    read: "Abrir la entrevista completa", video: "Entrevista en vídeo", allow: "Permitir YouTube y reproducir",
    play: "Reproducir vídeo", close: "Cerrar vídeo", unavailable: "Vídeo no disponible en el reproductor",
  },
  el: {
    interview: "Συνέντευξη", previous: "Προηγούμενη συνέντευξη", next: "Επόμενη συνέντευξη", selected: "Επιλεγμένη",
    read: "Άνοιγμα ολόκληρης της συνέντευξης", video: "Συνέντευξη σε βίντεο", allow: "Αποδοχή YouTube και αναπαραγωγή",
    play: "Αναπαραγωγή βίντεο", close: "Κλείσιμο βίντεο", unavailable: "Το βίντεο δεν είναι διαθέσιμο εδώ",
  },
  ar: {
    interview: "مقابلة", previous: "المقابلة السابقة", next: "المقابلة التالية", selected: "المقابلة المختارة",
    read: "افتح المقابلة كاملة", video: "مقابلة بالفيديو", allow: "السماح بيوتيوب وتشغيل الفيديو",
    play: "تشغيل الفيديو", close: "إغلاق الفيديو", unavailable: "الفيديو غير متاح في المشغّل",
  },
};

const pad = (value: number) => String(value).padStart(2, "0");

function StoryPhoto({ story, small = false }: { story: SectionStory; small?: boolean }) {
  const [failed, setFailed] = useState<string[]>([]);
  const image = [small && story.thumbnail, story.image].find(src => src && !failed.includes(src));
  const src = image || getYouTubeThumbnailUrl(story.videoUrl);
  if (!src || failed.includes(src)) return <span className={styles.noPhoto} aria-hidden="true">{story.title}</span>;
  return <EditorialPhoto src={src} alt={small || !image ? "" : story.alt} className={styles.photo}
    photo={image ? story.photo : undefined}
    loading={small ? "lazy" : "eager"} decoding="async" onError={() => setFailed(list => [...list, src])} />;
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">
    <path d={diagonal ? "M5 19 19 5M5 5h14v14" : "M3 12h18m-7-7 7 7-7 7"} />
  </svg>;
}

function Byline({ story }: { story: SectionStory }) {
  return (
    <div className={styles.by}>
      {story.authors.map(author => {
        const name = <>
          {author.portrait && <EditorialPhoto width={37} height={37} src={author.portrait} alt=""
            className={styles.avatar} onError={event => { event.currentTarget.hidden = true; }} />}
          <bdi>{author.name}</bdi>
        </>;
        return author.href
          ? <a key={author.id} className={styles.author} href={author.href}>{name}</a>
          : <b key={author.id} className={styles.author}>{name}</b>;
      })}
      <span>{story.date}</span>
    </div>
  );
}

export function InterviewCinema({ stories, lang, title }: { stories: SectionStory[]; lang: Lang; title: string }) {
  const [selection, setSelection] = useState<number>();
  const [allowed, setAllowed] = useState(false);
  const index = Math.max(0, stories.findIndex(item => item.id === selection));
  const story = stories[index];
  const video = getYouTubeWatchUrl(story?.videoUrl);
  const labels = copy[lang];
  const heading = useRef<HTMLHeadingElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const direction = getLanguageDirection(lang);
  const rtl = direction === "rtl";

  // Keep the marked thumbnail visible without moving the whole page.
  useEffect(() => {
    const list = reel.current;
    const item = list?.children[index];
    if (!list || !item) return;
    const box = list.getBoundingClientRect();
    const active = item.getBoundingClientRect();
    if (active.left < box.left - 1 || active.right > box.right + 1) {
      list.scrollBy({ left: rtl ? active.right - box.right : active.left - box.left });
    }
  }, [index, rtl]);

  function step(delta: number) {
    setSelection(stories[(index + delta + stories.length) % stories.length].id);
  }

  function choose(id: number) {
    setSelection(id);
    const node = heading.current;
    if (!node) return;
    node.focus({ preventScroll: true });
    const offset = document.querySelector(".site-header")?.getBoundingClientRect().height || 0;
    if (node.getBoundingClientRect().top < offset) {
      window.scrollBy({ top: node.getBoundingClientRect().top - offset - 15, behavior: "instant" });
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (stories.length < 2 || event.altKey || event.ctrlKey || event.metaKey ||
      (event.target as Element).closest("input,textarea,select,[contenteditable]")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const delta = (event.key === "ArrowRight") !== rtl ? 1 : -1;
    step(delta);
    if (reel.current?.contains(event.target as Node)) {
      const next = (index + delta + stories.length) % stories.length;
      (reel.current.children[next] as HTMLButtonElement)?.focus({ preventScroll: true });
    }
  }

  return (
    <section className={styles.cinema} dir={direction} aria-label={title} onKeyDown={onKeyDown} data-interview-cinema>
      <div className={styles.head}>
        <h1 ref={heading} tabIndex={-1}>{title}<span aria-hidden="true">.</span></h1>
        {stories.length > 1 && <div className={styles.controls}>
          <button type="button" aria-label={labels.previous} onClick={() => step(-1)}><Arrow /></button>
          <span dir="ltr">{pad(index + 1)} / {pad(stories.length)}</span>
          <button type="button" aria-label={labels.next} onClick={() => step(1)}><Arrow /></button>
        </div>}
      </div>
      {story ? (
        <div className={styles.feature}>
          {video ? (
            <InterviewPlayer key={story.id} title={story.title} url={video} labels={labels}
              allowed={allowed} allow={() => setAllowed(true)}>
              <StoryPhoto story={story} />
            </InterviewPlayer>
          ) : <div className={styles.movie}><StoryPhoto key={story.id} story={story} /></div>}
          <div className={styles.details}>
            <div aria-live="polite" aria-atomic="true">
              <span className={styles.eyebrow}>{labels.interview} {pad(index + 1)}</span>
              <h2>{story.title}</h2>
            </div>
            {story.intro && <p>{story.intro}</p>}
            <Byline story={story} />
            <a className={styles.read} href={story.href}>{labels.read} <Arrow diagonal /></a>
          </div>
        </div>
      ) : (
        <div className={styles.details}>
          <p>{readerPageCopy[lang].empty}</p>
          <a className={styles.read} href={withLang("/archive", lang)}>{readerPageCopy[lang].archive} <Arrow diagonal /></a>
        </div>
      )}
      {stories.length > 1 && <div className={styles.reel} ref={reel}>
        {stories.map((entry, number) => (
          <button type="button" className={styles.item} key={entry.id} onClick={() => choose(entry.id)}
            aria-pressed={index === number}>
            <span className={styles.thumb}>
              <StoryPhoto story={entry} small />
              {getYouTubeWatchUrl(entry.videoUrl) && <span className={styles.badge} aria-hidden="true">
                <svg width="15" height="15" fill="currentColor" viewBox="0 0 24 24">
                  {index === number && <rect x="2" y="4" width="20" height="16" rx="2" stroke="currentColor" fill="none" strokeWidth="2" />}
                  <path d={index === number ? "M10 8L16 12L10 16Z" : "M5 3L20 12L5 21Z"} />
                </svg>
              </span>}
            </span>
            <small>{pad(number + 1)} / {number === index ? labels.selected : entry.date}</small>
            <strong>{entry.title}</strong>
          </button>
        ))}
      </div>}
      {stories.length > 1 && <noscript>
        <ol className={styles.archive}>
          {stories.map(entry => <li key={entry.id}><a href={entry.href}>{entry.title}</a></li>)}
        </ol>
      </noscript>}
    </section>
  );
}
