"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { getYouTubeEmbedUrl, getYouTubeThumbnailUrl, getYouTubeWatchUrl } from "@/lib/video";
import type { Lang } from "@/lib/i18n";
import styles from "./home-video.module.css";

const labels: Record<Lang, string[]> = {
  sr: ["Snimak", "Dozvoli YouTube i pusti snimak", "Zatvori snimak", "Otvori na YouTube-u", "Plejer nije dostupan"],
  en: ["Video", "Allow YouTube and play", "Close video", "Open on YouTube", "Player unavailable"],
  tr: ["Video", "YouTube'a izin ver ve oynat", "Videoyu kapat", "YouTube'da aç", "Oynatıcı kullanılamıyor"],
  de: ["Video", "YouTube erlauben und abspielen", "Video schließen", "Auf YouTube öffnen", "Player nicht verfügbar"],
  es: ["Vídeo", "Permitir YouTube y reproducir", "Cerrar vídeo", "Abrir en YouTube", "Reproductor no disponible"],
  fr: ["Vidéo", "Autoriser YouTube et lire", "Fermer la vidéo", "Ouvrir sur YouTube", "Lecteur indisponible"],
  el: ["Βίντεο", "Αποδοχή YouTube και αναπαραγωγή", "Κλείσιμο βίντεο", "Άνοιγμα στο YouTube", "Μη διαθέσιμο πρόγραμμα αναπαραγωγής"],
  ar: ["فيديو", "السماح بيوتيوب وتشغيل الفيديو", "إغلاق الفيديو", "فتح على يوتيوب", "المشغّل غير متاح"],
};

// Both slots subscribe to one player lease. Moving it unmounts the old iframe,
// including its audio. Explicit permission is limited to this page session.
type Viewer = { owner: string; manual: boolean; allowed: boolean };
const initial: Viewer = { owner: "", manual: false, allowed: false };
let viewer = initial;
const subscribers = new Set<() => void>();
function subscribe(fn: () => void) {
  subscribers.add(fn);
  return () => { subscribers.delete(fn); if (!subscribers.size) viewer = initial; };
}
function select(owner: string, manual: boolean) {
  viewer = { owner, manual, allowed: viewer.allowed || manual };
  subscribers.forEach(fn => fn());
}
const snapshot = () => viewer;

export function useHomeVideo(url: string | null | undefined, lang: Lang, title: string, articleId: number, cover?: string) {
  const id = useId();
  // Two different stories can intentionally reference the very same clip.
  const key = id + ":" + articleId + ":" + (url || "");
  const [missing, setMissing] = useState<Set<string>>(() => new Set());
  const poster = [cover, getYouTubeThumbnailUrl(url)].find(src => src && !missing.has(src));
  const posterHost = useRef<HTMLDivElement>(null);
  const onPosterError = useCallback(() => {
    if (poster) setMissing(previous => new Set(previous).add(poster));
  }, [poster]);
  useEffect(() => {
    // An SSR poster can fail before React attaches its error listener.
    const image = posterHost.current?.querySelector("img");
    if (image?.complete && !image.naturalWidth) onPosterError();
  }, [onPosterError]);
  const state = useSyncExternalStore(subscribe, snapshot, () => initial);
  const host = useRef<HTMLDivElement>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  const [origin, setOrigin] = useState("");
  const [auto, setAuto] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const own = state.owner === key;
  const manual = own && state.manual;
  const href = getYouTubeWatchUrl(url);
  const words = labels[lang];

  useEffect(() => {
    const node = host.current;
    if (!node || !href) return;
    setOrigin(window.location.origin);
    setDismissed(false);
    setFailed(false);
    let intersecting = false;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function sync() {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      setAuto(!motion.matches && !saveData);
      setVisible(intersecting && !document.hidden);
      if ((!intersecting || document.hidden) && viewer.owner === key) select("", false);
    }
    const observer = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting && entry.intersectionRatio > 0;
      sync();
    });
    observer.observe(node);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      if (viewer.owner === key) select("", false);
    };
  }, [key, href]);

  useEffect(() => {
    if (visible && href && auto && state.allowed && !viewer.owner && !failed && !dismissed) select(key, false);
    if (own && !manual && !auto) select("", false);
  }, [visible, href, auto, state.allowed, state.owner, key, failed, dismissed, own, manual]);

  // On phones a long headline can put the play button a screen below the
  // poster. Keep the player in view after opening without moving page focus on
  // automatic playback.
  useEffect(() => {
    if (!manual || !origin) return;
    host.current?.scrollIntoView({ block: "center", behavior: "instant" });
    iframe.current?.focus({ preventScroll: true });
  }, [manual, origin]);

  // The IFrame API reports disabled embedding as an error even after load.
  // Check both the source window and exact origin before acting on a message.
  useEffect(() => {
    if (!own || !href) return;
    const fail = () => {
      if (viewer.owner === key) { setFailed(true); select("", false); }
    };
    const listen = () => iframe.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "listening", id: iframe.current.id, channel: "widget" }),
      "https://www.youtube-nocookie.com"
    );
    const poll = window.setInterval(listen, 500);
    const deadline = window.setTimeout(fail, 12000);
    const clear = () => { window.clearInterval(poll); window.clearTimeout(deadline); };
    function message(event: MessageEvent) {
      if (event.source !== iframe.current?.contentWindow ||
        !["https://www.youtube-nocookie.com", "https://www.youtube.com"].includes(event.origin)) return;
      try {
        const payload = JSON.parse(event.data);
        if (payload.event === "onError" || payload.info?.errorCode) fail();
        if (["onReady", "infoDelivery", "initialDelivery"].includes(payload.event)) clear();
      } catch { /* Other player messages are unrelated. */ }
    }
    window.addEventListener("message", message);
    return () => { clear(); window.removeEventListener("message", message); };
  }, [own, manual, key, href]);

  if (!href) return { frame: null, trigger: null, manual: false, poster, posterHost, onPosterError };
  const embed = new URL(getYouTubeEmbedUrl(href, manual ? "article" : "hero")!);
  embed.hostname = "www.youtube-nocookie.com";
  if (origin) embed.searchParams.set("origin", origin);
  const toggle = () => {
    setFailed(false);
    setDismissed(manual);
    if (manual) { select("", false); button.current?.focus(); }
    else select(key, true);
  };
  return {
    poster, posterHost, onPosterError,
    manual,
    trigger: <>
      <button type="button" ref={button} className={styles.play} aria-expanded={manual}
        aria-label={manual ? words[2] : words[1]} title={manual ? words[2] : words[1]} onClick={toggle}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d={manual ? "M4 4l12 12M4 16 16 4" : "M5 3 16 10 5 17Z"}/></svg>
        {manual ? words[2] : words[0]}
      </button>
      {(manual || failed) && <a className={styles.source} href={href} target="_blank" rel="noopener noreferrer" title={failed ? words[4] : words[3]}>{words[3]} ↗</a>}
    </>,
    frame: <div ref={host} className={styles.frame} data-home-player={manual ? "manual" : own ? "muted" : "poster"}>
      {own && origin && <iframe ref={iframe} id={"video-" + id} key={String(manual) + key}
        title={title} src={embed.href} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" tabIndex={manual ? 0 : -1} aria-hidden={!manual}
        onError={() => { setFailed(true); if (viewer.owner === key) select("", false); }} />}
    </div>,
  };
}
