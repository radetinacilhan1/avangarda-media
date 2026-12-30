"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { createPortal } from "react-dom";
import type { Lang } from "@/lib/i18n";
import { displayedRatio } from "@/lib/photo-orientation";
import { frameCounter, galleryLabels, stripIndexes, type GalleryFrame } from "@/lib/gallery-reader";
import { EditorialPhoto } from "./editorial-photo";
import { AiDisclosure } from "./editorial-details";
import { Arrow, FrameCounter } from "./gallery-controls";
import ui from "./gallery-pages.module.css";
import styles from "./gallery-lightbox.module.css";

type Props = {
  images: GalleryFrame[];
  title: string;
  lang: Lang;
  closeLabel: string;
  albumHref?: string;
  initialIndex?: number;
  place?: string;
};

type Navigate = (index: number) => void;

export function GalleryInfo({ label, close, title, children }: {
  label: string; close: string; title: string; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  return <>
    <button className={ui.underline} onClick={() => dialog.current?.showModal()} aria-haspopup="dialog">{label} <span aria-hidden>＋</span></button>
    <dialog ref={dialog} className={styles.about} aria-labelledby={id}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <div className={ui.between}>
          <span className={ui.cap}>{label}</span>
          <button className={ui.box} onClick={() => dialog.current?.close()} aria-label={close}>✕</button>
        </div>
        <h2 id={id}>{title}</h2>
        {children}
      </div>
    </dialog>
  </>;
}

function Expand() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
    <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>
  </svg>;
}

function Photo({ frame, size, onRatio }: {
  frame: GalleryFrame; size: "preview" | "image" | "tiny"; onRatio?: (ratio: number) => void;
}) {
  const src = size === "image" ? frame.src : (size === "tiny" && frame.railUrl) || frame.thumbnailUrl || frame.src;
  return <EditorialPhoto
    className={styles[size]} photo={frame} src={src} alt={frame.alt} width={frame.width} height={frame.height}
    loading={size === "image" ? "eager" : "lazy"} decoding="async" draggable={false}
    data-protected-media="true" data-downloadable={frame.downloadable || undefined} data-watermark={frame.watermark || undefined}
    onLoad={event => {
      if (!onRatio || displayedRatio(frame)) return;
      const { naturalWidth, naturalHeight } = event.currentTarget;
      const ratio = displayedRatio({ width:naturalWidth, height:naturalHeight, rotation:frame.rotation });
      if (ratio) onRatio(ratio);
    }} />;
}

function Caption({ frame, lang, count, place }: {
  frame: GalleryFrame; lang: Lang; count: string; place?: string;
}) {
  const credit = frame.creditDisplay;
  return <div className={styles.caption}>
    <div className={ui.between}><span dir="ltr">{count}</span>{place && <small>{place}</small>}</div>
    {frame.caption && <p dir="auto">{frame.caption}</p>}
    {credit && <div className={styles.credit} dir="auto">
      {credit.prefix} · {credit.mainText}
      {credit.preLinkText && <> {credit.preLinkText}</>}
      {credit.linkText && credit.linkUrl && <> <a href={credit.linkUrl} target="_blank" rel="noreferrer noopener nofollow">{credit.linkText}</a></>}
      {credit.suffixText && <div>{credit.suffixText}</div>}
    </div>}
    <AiDisclosure lang={lang} value={frame.aiData}/>
  </div>;
}

function Strip({ images, lang, albumHref, title, open }: Pick<Props, "images" | "lang" | "title" | "albumHref"> & {
  open: (index: number, button: HTMLButtonElement) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  const [edge, setEdge] = useState(0);
  const labels = galleryLabels(lang);
  useEffect(() => {
    const el = rail.current!;
    const check = () => {
      const max = el.scrollWidth - el.clientWidth;
      const x = Math.abs(el.scrollLeft);
      setOverflow(max > 1);
      setEdge(x <= 1 ? -1 : x >= max - 1 ? 1 : 0);
    };
    const observer = new ResizeObserver(check);
    observer.observe(el);
    el.addEventListener("scroll", check);
    check();
    return () => { observer.disconnect(); el.removeEventListener("scroll", check); };
  }, [images]);

  function move(step: number) {
    const el = rail.current!;
    const left = step * (lang === "ar" ? -1 : 1) * el.clientWidth * .85;
    el.scrollBy({ left, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className={styles.strip} data-gallery-strip>
    <div className={styles.roll} ref={rail} role="group" aria-label={labels.photos + " · " + title}>
      {stripIndexes(images).map(i => <button key={i} className={styles.imageButton} type="button" data-frame={i + 1}
        style={{aspectRatio: displayedRatio(images[i])}} aria-haspopup="dialog"
        aria-label={`${labels.expand} ${frameCounter(i, images.length)} · ${images[i].alt}`}
        onClick={e => open(i,e.currentTarget)}>
        <Photo frame={images[i]} size="preview"/>
      </button>)}
    </div>
    <div className={ui.between}>
      <a className={ui.underline} href={albumHref}>{labels.open}</a>
      {overflow && <div className={ui.steps}>
        <button className={ui.box} onClick={() => move(-1)} disabled={edge===-1} aria-label={labels.prevPhoto}><Arrow back/></button>
        <button className={ui.box} onClick={() => move(1)} disabled={edge===1} aria-label={labels.nextPhoto}><Arrow/></button>
      </div>}
    </div>
  </div>;
}

function FrameRail({ images, index, lang, select }: {
  images: GalleryFrame[]; index: number; lang: Lang; select: Navigate;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const labels = galleryLabels(lang);
  useEffect(() => {
    const el = rail.current!;
    const center = () => {
      const button = el.children[index];
      if (!button) return;
      const box = button.getBoundingClientRect();
      el.scrollLeft += box.left + box.width/2 - el.getBoundingClientRect().left - el.clientWidth/2;
    };
    const observer = new ResizeObserver(center);
    observer.observe(el);
    center();
    return () => observer.disconnect();
  }, [index]);
  return <div ref={rail} className={styles.rail} aria-label={labels.photos} role="group"
    onKeyDown={e => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const delta = (e.key === "ArrowRight") !== (lang === "ar") ? 1 : -1;
      const next = (index + delta + images.length) % images.length;
      select(next);
      (rail.current?.children[next] as HTMLButtonElement)?.focus({preventScroll:true});
    }}>
    {images.map((frame, i) => <button key={i} aria-pressed={i===index} tabIndex={i===index?0:-1}
      aria-label={frameCounter(i, images.length)+" · "+frame.alt} onClick={() => select(i)}>
      <Photo size="tiny" frame={frame}/>
    </button>)}
  </div>;
}

// A single selected row drives the page, lightbox, caption, counter and rails.
export function GalleryLightbox({ images, title, lang, closeLabel, albumHref, initialIndex=0, place }: Props) {
  const [index, setIndex] = useState(initialIndex);
  const [isOpen, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [measured, setMeasured] = useState<{index:number; ratio:number}>();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const touchOrigin = useRef<{x:number;y:number;id:number} | null>(null);
  const frame = images[index];
  const total = images.length;
  const ratio = displayedRatio(frame) || (measured?.index===index && measured.ratio) || 1;
  const labels = galleryLabels(lang);
  const rtl = lang === "ar";
  const count = frameCounter(index, total);

  function open(i: number, button: HTMLButtonElement) {
    opener.current = button;
    setIndex(i);
    setOpen(true);
    setZoom(false);
  }

  function select(i: number) {
    setZoom(false);
    setIndex((i + total) % total);
    touchOrigin.current = null;
  }

  useEffect(() => {
    if (albumHref || !total) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("frame") && index===0) return;
    if (url.searchParams.get("frame")===String(index+1)) return;
    url.searchParams.set("frame", String(index+1));
    window.history.replaceState(null,"",url.href);
  }, [albumHref, total, index]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current!;
    const origin = opener.current;
    // The native dialog provides focus containment. Also lock the body on iOS.
    const {body} = document;
    const x = scrollX, y = scrollY;
    const scrollbar = innerWidth - document.documentElement.clientWidth;
    const {overflow, position, top, left, right, width, paddingInlineEnd} = body.style;
    if (scrollbar) body.style.paddingInlineEnd = scrollbar + parseFloat(getComputedStyle(body).paddingInlineEnd) + "px";
    Object.assign(body.style,{overflow:"hidden",position:"fixed",top:-y+"px",left:-x+"px",right:"0",width:"100%"});
    dialog.showModal();
    dialog.querySelector<HTMLButtonElement>("[data-close]")?.focus({preventScroll:true});
    return () => {
      dialog.close();
      Object.assign(body.style,{overflow, position, top, left, right, width, paddingInlineEnd});
      window.scrollTo({left:x,top:y,behavior:"instant"});
      if (origin?.isConnected) origin.focus({preventScroll:true});
      touchOrigin.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    if ((!isOpen && albumHref) || total < 2) return;
    const keys = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (!isOpen && document.querySelector("dialog[open]")) return;
      if ((e.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable=true],header,footer")) return;
      if (e.key!=="ArrowLeft" && e.key!=="ArrowRight") return;
      e.preventDefault();
      setZoom(false);
      const step = (e.key==="ArrowRight") !== rtl ? 1 : -1;
      setIndex(old => (old+step+total)%total);
    };
    document.addEventListener("keydown",keys);
    return () => document.removeEventListener("keydown",keys);
  }, [isOpen, albumHref, rtl, total]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog?.open && !dialog.contains(document.activeElement)) {
      dialog.querySelector<HTMLButtonElement>("[data-close]")?.focus({ preventScroll:true });
    }
  }, [index]);

  if (!frame) return null;
  const gestures = {
    onTouchStart(e: TouchEvent) {
      const point = e.touches.length === 1 && !zoom ? e.touches[0] : null;
      touchOrigin.current = point ? {x:point.clientX,y:point.clientY,id:point.identifier} : null;
    },
    onTouchMove(e: TouchEvent) {
      const start = touchOrigin.current, point = e.touches[0];
      if (!start || e.touches.length!==1) { touchOrigin.current=null; return; }
      const dy = Math.abs(point.clientY-start.y);
      if (dy>16 && dy>=Math.abs(point.clientX-start.x)) touchOrigin.current=null;
    },
    onTouchCancel(){ touchOrigin.current=null; },
    onTouchEnd(e: TouchEvent) {
      const start=touchOrigin.current;
      touchOrigin.current=null;
      if (!start) return;
      const end = Array.from(e.changedTouches).find(p => p.identifier===start.id);
      if (!end) return;
      const dx=end.clientX-start.x, dy=end.clientY-start.y;
      if (Math.abs(dx)<48 || Math.abs(dx)<Math.abs(dy)*1.5) return;
      select(index + ((dx<0)!==rtl ? 1 : -1));
    },
  };
  const steps = total > 1 && <div className={ui.steps} role="group" aria-label={labels.photos}>
    <button className={ui.box} onClick={() => select(index-1)} aria-label={labels.prevPhoto}><Arrow back/></button>
    <FrameCounter index={index} length={total}/>
    <button className={ui.box} onClick={() => select(index+1)} aria-label={labels.nextPhoto}><Arrow/></button>
  </div>;
  const rail = total>1 && <FrameRail images={images} index={index} select={select} lang={lang}/>;
  const photo = <span className={styles.mat} style={{aspectRatio:ratio, width:`min(100%, calc(var(--frame-height) * ${ratio}))`}}>
    <Photo key={index} frame={frame} size="image" onRatio={value => setMeasured({index,ratio:value})}/>
  </span>;
  return <>
    {albumHref ? <Strip images={images} lang={lang} title={title} albumHref={albumHref} open={open}/> :
      <div className={styles.deck} data-gallery-deck={index+1} data-orientation={ratio<1?"portrait":ratio>1?"landscape":"square"} id="kadar">
        <div className={styles.stage}>
          <button className={styles.imageButton} {...gestures} aria-haspopup="dialog" aria-label={labels.expand+" · "+frame.alt}
            onClick={e=>open(index,e.currentTarget)}>
            {photo}
            <span className={styles.expand}><Expand/></span>
          </button>
        </div>
        <div className={styles.info}>
          <Caption key={index} frame={frame} lang={lang} count={count}/>
          <div className={ui.between+" "+styles.view}>
            {steps}
            <button className={ui.underline} aria-haspopup="dialog" onClick={e=>open(index,e.currentTarget)}><Expand/>{labels.expand}</button>
          </div>
          {rail}
        </div>
      </div>}

    {isOpen && createPortal(<dialog ref={dialogRef} className={styles.dialog} aria-label={title} data-gallery-lightbox={index+1}
      onCancel={e=>{e.preventDefault();setOpen(false);}}
      onClick={e=>{if(e.target===e.currentTarget)setOpen(false);}}>
      <div className={styles.toolbar}>
        <h2>{title}</h2>
        {steps}
        <button data-close className={ui.box} aria-label={closeLabel} onClick={()=>setOpen(false)}>✕</button>
      </div>
      <div className={styles.viewing}>
        <div className={styles.viewport} data-zoom={zoom} {...gestures}>
          <button onClick={()=>setZoom(!zoom)} aria-label={labels.expand} aria-pressed={zoom}>{photo}</button>
        </div>
        <div key={index} className={styles.panel} tabIndex={0}>
          <Caption frame={frame} lang={lang} count={count} place={place}/>
          {albumHref && <a className={ui.underline} href={albumHref+"?frame="+(index+1)+"#kadar"}>{labels.open}<Arrow/></a>}
        </div>
      </div>
      {rail}
    </dialog>, document.body)}
  </>;
}
