"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from "@/lib/video";
import styles from "./interview-cinema.module.css";

type PlayerLabels = {
  video: string;
  allow: string;
  play: string;
  close: string;
  unavailable: string;
};

type Props = {
  title: string;
  url: string;
  labels: PlayerLabels;
  allowed: boolean;
  allow: () => void;
  children: ReactNode;
};

const host = "https://www.youtube-nocookie.com";
type Mode = "waiting" | "auto" | "manual" | "blocked" | "controls" | "failed" | "closed";

// Match the homepage policy. Consent lasts only as long as this section is
// open. After that first click each newly selected film gets one autoplay
// attempt. Visibility changes never restart a manually paused player.
export function InterviewPlayer({ title, url, labels, allowed, allow, children }: Props) {
  const [mode, setMode] = useState<Mode>("waiting");
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const visible = useRef(false);
  const id = useId();
  const href = getYouTubeWatchUrl(url);
  const open = mode === "auto" || mode === "manual" || mode === "controls";

  useEffect(() => {
    const target = stage.current;
    if (!target || !href) return;
    const header = document.querySelector(".site-header");
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let intersection: IntersectionObserver;
    let inView = false;
    let centered = false;

    function sync() {
      const fullscreen = !!frame.current && document.fullscreenElement === frame.current;
      visible.current = (inView || fullscreen) && !document.hidden;
      if (!visible.current) {
        frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), host);
        return;
      }
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
      if (allowed && centered && !motion.matches && !saveData) {
        setMode(current => current === "waiting" ? "auto" : current);
      }
    }

    const observe = () => {
      intersection?.disconnect();
      const top = Math.ceil(header?.getBoundingClientRect().height || 0);
      // A 16:9 film may be taller than the usable landscape viewport.
      const enough = Math.max(0.1, Math.min(0.5, (window.innerHeight - top) * 0.8 / target.offsetHeight));
      intersection = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio > 0;
        centered = inView && entry.intersectionRatio >= enough;
        sync();
      }, { rootMargin: "-" + top + "px 0px 0px", threshold: [0, enough] });
      intersection.observe(target);
    };
    const resize = new ResizeObserver(observe);
    resize.observe(target);
    if (header) resize.observe(header);
    observe();
    const leave = () => {
      visible.current = false;
      setMode(current => current === "waiting" ? current : "closed");
    };
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("fullscreenchange", sync);
    window.addEventListener("pagehide", leave);
    window.addEventListener("resize", observe);
    return () => {
      resize.disconnect();
      intersection.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("fullscreenchange", sync);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("resize", observe);
    };
  }, [allowed, href]);

  useEffect(() => {
    if (restoreFocus.current) {
      trigger.current?.focus({ preventScroll: true });
      restoreFocus.current = false;
    }
    const player = frame.current;
    if (!open || !player) return;
    if (mode !== "auto") player.focus({ preventScroll: true });
    // Use the existing iframe channel without loading a remote script into
    // the document. A load event alone cannot detect disabled embeds.
    const send = (payload: object) => player.contentWindow?.postMessage(JSON.stringify(payload), host);
    const listen = () => send({ event: "listening", id: player.id, channel: "widget" });
    const poll = window.setInterval(listen, 400);
    let ready = false;
    let started = false;
    const deadline = window.setTimeout(() => {
      if (!ready) setMode("failed");
      else if (!started && mode !== "controls") setMode("blocked");
    }, 12000);
    function message(event: MessageEvent) {
      if (event.source !== player?.contentWindow || event.origin !== host) return;
      try {
        const { event: type, info } = JSON.parse(event.data);
        if (type === "onError" || info?.errorCode) { setMode("failed"); return; }
        if (type === "onAutoplayBlocked" && mode !== "controls") { setMode("blocked"); return; }
        if (!ready && ["onReady", "infoDelivery", "initialDelivery"].includes(type)) {
          ready = true;
          window.clearInterval(poll);
          for (const name of ["onError", "onAutoplayBlocked", "onStateChange"]) {
            send({ event: "command", func: "addEventListener", args: [name] });
          }
        }
        const state = type === "onStateChange" ? info : info?.playerState;
        if (state === 1 || state === 2) {
          started = true;
          window.clearTimeout(deadline);
          if (state === 1 && (!visible.current || document.hidden)) {
            send({ event: "command", func: "pauseVideo", args: [] });
          }
        }
      } catch { /* Ignore non-player messages. */ }
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.fullscreenElement &&
        player.closest("[data-interview-cinema]")?.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", escape);
    window.addEventListener("message", message);
    listen();
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(deadline);
      document.removeEventListener("keydown", escape);
      window.removeEventListener("message", message);
    };
  }, [mode, open]);

  if (!href) return children;
  const embed = new URL(getYouTubeEmbedUrl(href, "article", { autoplay: mode !== "controls" })!);
  embed.hostname = "www.youtube-nocookie.com";
  if (open) embed.searchParams.set("origin", window.location.origin);

  function start() {
    allow();
    setMode(mode === "blocked" ? "controls" : "manual");
  }
  function close() {
    restoreFocus.current = true;
    setMode("closed");
  }
  return (
    <div className={styles.media}>
      <div ref={stage} className={styles.movie} data-interview-player={mode}>
        {children}
        {open ? (
          <iframe ref={frame} id={"cinema-" + id} title={title} src={embed.href}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin" onError={() => setMode("failed")} />
        ) : (
          <button ref={trigger} type="button" className={styles.play} onClick={start}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 3 L21 12 L5 21Z" /></svg>
            {allowed ? labels.play : labels.allow}
          </button>
        )}
      </div>
      <div className={styles.caption}>
        {open ? <button type="button" onClick={close}>{labels.close} ×</button> :
          <span role="status">{mode === "failed" ? labels.unavailable : labels.video}</span>}
        <a href={href} target="_blank" rel="noopener noreferrer">YouTube <span aria-hidden="true">↗</span></a>
      </div>
    </div>
  );
}
