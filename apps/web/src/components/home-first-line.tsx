"use client";

import { EditorialPhoto } from "@/components/editorial-photo";
import { useHomeVideo } from "@/components/home-video";
import type { Lang } from "@/lib/i18n";
import type { PhotoPlacement } from "@/lib/photo-orientation";
import s from "./home-first-line.module.css";

type FrontStory = {
  id: number;
  title: string;
  href: string;
  imageUrl: string;
  photo?: PhotoPlacement;
  alt: string;
  videoUrl?: string | null;
  author: string;
  place: string;
  sectionLabel: string;
  dateLabel: string;
  dateTime?: string;
  badges: { key: string; label: string }[];
};

type FirstLineProps = {
  lang: Lang;
  heading: string;
  eyebrow: string;
  archiveHref: string;
  stories: FrontStory[];
  read: string;
};

const labels: Record<Lang, [string, string]> = {
  sr: ["Sve priče", "Piše"],
  en: ["All stories", "By"],
  fr: ["Toutes les histoires", "Par"],
  tr: ["Tüm haberler", "Yazar"],
  de: ["Alle Beiträge", "Von"],
  es: ["Todas las historias", "Por"],
  el: ["Όλες οι ιστορίες", "Από"],
  ar: ["كل القصص", "بقلم"],
};

function Arrow({ straight = false }: { straight?: boolean }) {
  return <svg className={s.arrow} viewBox="0 0 24 24" aria-hidden="true">
    <path d={straight ? "M2 12h20m-9-9 9 9-9 9" : "M4 20 20 4M4 4h16v16"} />
  </svg>;
}

function Story({ story, lang, read, lead = false }: Pick<FirstLineProps,"lang" | "read"> & { story: FrontStory; lead?: boolean }) {
  const video = useHomeVideo(story.videoUrl, lang, story.title, story.id, story.imageUrl);
  const hasMedia = Boolean(video.poster || story.videoUrl);

  return <article className={lead ? s.lead : s.side} data-open={video.manual} data-media={hasMedia}>
    {hasMedia && <div className={s.poster} ref={video.posterHost}>
      {video.poster && <a href={story.href} tabIndex={-1} className={s.crop}>
        <EditorialPhoto className={s.image} src={video.poster} photo={video.poster === story.imageUrl ? story.photo : undefined}
          onError={video.onPosterError} alt={video.poster === story.imageUrl ? story.alt || story.title : story.title} loading="lazy" decoding="async" referrerPolicy="no-referrer" />
      </a>}
      {video.frame}
    </div>}
    {(video.trigger || (lead && story.place)) && <div className={s.toolbar}>
      {lead && story.place && <span className={s.place}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7" /></svg>
        {story.place}
      </span>}
      {video.trigger && <div className={s.play}>{video.trigger}</div>}
    </div>}
    <div className={s.body}>
      <div className={s.meta}>
        {story.sectionLabel && <b>{story.sectionLabel}</b>}
        {story.dateLabel && <time dateTime={story.dateTime}>{story.dateLabel}</time>}
        {story.badges.map(badge => <b key={badge.key}>{badge.label}</b>)}
      </div>
      <h3><a href={story.href}><span>{story.title}</span>{!lead && <> <Arrow /></>}</a></h3>
      {lead && <div className={s.credit}>
        {story.author && <span>{labels[lang][1]} <b>{story.author}</b></span>}
        <a href={story.href}>{read} <Arrow straight /></a>
      </div>}
    </div>
  </article>;
}

export function HomeFirstLine({ lang, heading, eyebrow, archiveHref, stories, read }: FirstLineProps) {
  const [lead, ...others] = stories;
  if (!lead) return null;
  return <section className={s.firstLine} data-home-first-line aria-labelledby="first-line-heading">
    <span className={s.eyebrow}>{eyebrow}</span>
    <div className={s.header}>
      <h2 id="first-line-heading">{heading}<span aria-hidden="true">.</span></h2>
      <a href={archiveHref}>{labels[lang][0]} <Arrow /></a>
    </div>
    <div className={s.grid}>
      <Story key={lead.id} story={lead} lang={lang} read={read} lead />
      {!!others.length && <div className={s.list}>
        {others.map(story => <Story key={story.id} story={story} lang={lang} read={read} />)}
      </div>}
    </div>
  </section>;
}
