"use client";

import { useHomeVideo } from "@/components/home-video";
import { EditorialPhoto } from "@/components/editorial-photo";
import type { PhotoPlacement } from "@/lib/photo-orientation";
import type { Lang } from "@/lib/i18n";
import styles from "./home-hero-showcase.module.css";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

type HeroSlide = {
  note?: ReactNode;
  id: number;
  href: string;
  title: string;
  subtitle?: string;
  sectionLabel: string;
  badges?: { key: string; label: string }[];
  dateLabel: string;
  dateTime?: string;
  styleLabel: string;
  focusLabel: string;
  imageUrl?: string;
  alt?: string;
  photo?: PhotoPlacement;
  videoUrl?: string | null;
  isPlaceholder?: boolean;
};

type HomeHeroShowcaseProps = {
  slides: HeroSlide[];
  dir?: "ltr" | "rtl";
  lang?: Lang;
  labels: {
    heroEyebrow: string;
    heroPrimary: string;
    heroSecondary: string;
    archive: string;
    heroFocus: string;
    heroDate: string;
    heroStyle: string;
    next: string;
    previous: string;
    volumeUp: string;
    volumeDown: string;
    mute: string;
    unmute: string;
    audioControls: string;
    storyTabs: string;
  };
  archiveHref: string;
  searchHref: string;
};

const ROTATE_MS = 45000;

export const HERO_PLAYBACK_LABELS: Record<Lang, { pause: string; resume: string }> = {
  sr: { pause: "Pauziraj naslovne priče", resume: "Nastavi naslovne priče" },
  en: { pause: "Pause headline stories", resume: "Resume headline stories" },
  tr: { pause: "Manşetleri duraklat", resume: "Manşetleri sürdür" },
  fr: { pause: "Mettre les titres en pause", resume: "Reprendre les titres" },
  de: { pause: "Titelgeschichten pausieren", resume: "Titelgeschichten fortsetzen" },
  es: { pause: "Pausar las historias de portada", resume: "Reanudar las historias de portada" },
  el: { pause: "Παύση κύριων ιστοριών", resume: "Συνέχιση κύριων ιστοριών" },
  ar: { pause: "إيقاف القصص الرئيسية مؤقتًا", resume: "استئناف القصص الرئيسية" }
};

export function HomeHeroShowcase({
  slides,
  dir = "ltr",
  lang = "sr",
  labels,
  archiveHref,
  searchHref
}: HomeHeroShowcaseProps) {
  const [index, setIndex] = useState(0);
  const [manuallyPaused, setManuallyPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const activeSlide = slides[index] ?? slides[0];
  const video = useHomeVideo(activeSlide?.videoUrl, lang, activeSlide?.title ?? "", activeSlide?.id, activeSlide?.imageUrl);
  const isRtl = dir === "rtl";
  const frozen = manuallyPaused || !visible || !foreground || hovered || focused || video.manual;
  const [allowMotion, setAllowMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotion = () => setReducedMotion(media.matches);
    const updateVisibility = () => setForeground(document.visibilityState === "visible");
    updateMotion();
    updateVisibility();
    media.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateVisibility);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
    }, { threshold: 0.08 });
    if (showcaseRef.current) observer.observe(showcaseRef.current);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (slides.length <= 1 || frozen || (reducedMotion && !allowMotion)) return;
    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, ROTATE_MS);
    return () => window.clearTimeout(timer);
  }, [slides.length, index, frozen, reducedMotion, allowMotion]);

  useEffect(() => {
    if (index >= slides.length) setIndex(0);
  }, [index, slides.length]);

  if (!activeSlide) {
    return null;
  }

  const isPlaceholder = activeSlide.isPlaceholder === true;
  const playbackCopy = HERO_PLAYBACK_LABELS[lang];

  function handleStoryKey(event: KeyboardEvent<HTMLButtonElement>, slideIndex: number) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    let nextIndex: number;
    if (event.key === "ArrowRight") nextIndex = (slideIndex + (isRtl ? -1 : 1) + slides.length) % slides.length;
    else if (event.key === "ArrowLeft") nextIndex = (slideIndex + (isRtl ? 1 : -1) + slides.length) % slides.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = slides.length - 1;
    else return;
    event.preventDefault();
    setIndex(nextIndex);
    document.getElementById(`home-hero-tab-${slides[nextIndex].id}`)?.focus();
  }

  const paused = manuallyPaused || (reducedMotion && !allowMotion);
  function renderCopy(slide: HeroSlide, measure = false) {
    return <div key={measure ? slide.id : "active"} className={styles.copy + (measure ? " " + styles.measure : "")}
      aria-hidden={measure || undefined} id={measure ? undefined : "home-hero-story"}
      role={measure || isPlaceholder ? undefined : "tabpanel"}
      aria-labelledby={measure || isPlaceholder ? undefined : "home-hero-tab-" + slide.id}>
      <div className={styles.meta}>
        {slide.sectionLabel && <span>{slide.sectionLabel}</span>}
        {slide.dateLabel && <time dateTime={slide.dateTime}>{slide.dateLabel}</time>}
        {slide.badges?.map(badge => <span key={badge.key}>{badge.label}</span>)}
      </div>
      {measure ? <div className={styles.title}>{slide.title}</div> :
        <a href={slide.href} className={styles.headline}><h1 className={styles.title}>{slide.title}</h1></a>}
      {slide.subtitle && <p>{slide.subtitle}</p>}
      <div className={styles.actions}>
        {measure ? <>
          <span className={styles.read}>{labels.heroPrimary} →</span>
          <span className={styles.more}>{labels.heroSecondary} ↗</span>
        </> : <>
          <a className={styles.read} href={slide.href}>{labels.heroPrimary}<span aria-hidden="true">→</span></a>
          <a className={styles.more} href={searchHref}>{labels.heroSecondary}<span aria-hidden="true">↗</span></a>
          {video.trigger}
        </>}
      </div>
    </div>;
  }

  return <>
    <article ref={showcaseRef} className={styles.showcase} data-home-hero data-autoplay-paused={paused || frozen}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
      <div className={styles.bar}>
        <span>{labels.heroEyebrow}</span>
        <a href={archiveHref}>{labels.archive}<span aria-hidden="true"> ↗</span></a>
      </div>
      <div className={styles.film} data-open={video.manual} data-image={Boolean(video.poster || activeSlide.videoUrl)}>
        {(video.poster || activeSlide.videoUrl) && <div className={styles.poster} ref={video.posterHost}>
          {video.poster && <EditorialPhoto photo={video.poster === activeSlide.imageUrl ? activeSlide.photo : undefined} className={styles.image}
            src={video.poster} onError={video.onPosterError} alt={video.poster === activeSlide.imageUrl ? activeSlide.alt || activeSlide.title : activeSlide.title} referrerPolicy="no-referrer" />}
          {video.frame}
        </div>}
        <div className={styles.copyStack}>
          {slides.map(slide => renderCopy(slide, true))}
          {renderCopy(activeSlide)}
        </div>
      </div>
      {!isPlaceholder && <>
        <div className={styles.facts}>
          {activeSlide.focusLabel && <span><b>{labels.heroFocus}</b>{activeSlide.focusLabel}</span>}
          {activeSlide.styleLabel && <span><b>{labels.heroStyle}</b>{activeSlide.styleLabel}</span>}
        </div>
        <div className={styles.controls}>
          <b dir="ltr">{String(index + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</b>
          <div className={styles.progress} role="tablist" aria-label={labels.storyTabs}>
            {slides.map((slide, i) => <button key={slide.id} type="button" role="tab"
              id={"home-hero-tab-" + slide.id} aria-controls="home-hero-story"
              tabIndex={i === index ? 0 : -1} aria-selected={i === index} aria-label={slide.title}
              onClick={() => setIndex(i)} onKeyDown={event => handleStoryKey(event, i)}><i /></button>)}
          </div>
          {slides.length > 1 && <>
            <button type="button" aria-label={labels.previous}
              onClick={() => setIndex(current => (current - 1 + slides.length) % slides.length)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>
            </button>
            <button type="button" aria-label={paused ? playbackCopy.resume : playbackCopy.pause}
              aria-pressed={paused} onClick={() => { setManuallyPaused(!paused); setAllowMotion(paused && reducedMotion); }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? "M7 4 20 12 7 20Z" : "M8 5v14M16 5v14"}/></svg>
            </button>
            <button type="button" aria-label={labels.next}
              onClick={() => setIndex(current => (current + 1) % slides.length)}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
            </button>
          </>}
        </div>
      </>}
    </article>
    {activeSlide.note && <div className={styles.noteSlot}
      onPointerEnter={event => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={() => setFocused(false)}>{activeSlide.note}</div>}
  </>;
}
