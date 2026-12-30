import { frameCounter } from "@/lib/gallery-reader";
import styles from "./gallery-pages.module.css";

export function Arrow({ back = false }: { back?: boolean }) {
  return <svg className={styles.arrow} aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d={back ? "M15 4l-8 8 8 8" : "M9 4l8 8-8 8"}/>
  </svg>;
}

export function FrameCounter({ index, length }: { index: number; length: number }) {
  return <span className={styles.counter} dir="ltr" aria-live="polite" aria-atomic="true">{frameCounter(index, length)}</span>;
}
