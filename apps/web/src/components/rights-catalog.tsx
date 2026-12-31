"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { withLang, type Lang } from "@/lib/i18n";
import type { HumanRightSummary, HumanRightsCopy } from "@/lib/human-rights";
import styles from "./rights-catalog.module.css";

const labels = {
  sr: ["Pretraži prava", "Obriši pretragu", "Zatvori"],
  en: ["Search rights", "Clear search", "Close"],
  tr: ["Hak ara", "Aramayı temizle", "Kapat"],
  fr: ["Rechercher un droit", "Effacer la recherche", "Fermer"],
  de: ["Rechte suchen", "Suche löschen", "Schließen"],
  es: ["Buscar derechos", "Borrar búsqueda", "Cerrar"],
  el: ["Αναζήτηση δικαιωμάτων", "Εκκαθάριση αναζήτησης", "Κλείσιμο"],
  ar: ["ابحث عن حق", "مسح البحث", "إغلاق"]
} satisfies Record<Lang, string[]>;

function normalize(value: string, lang: Lang) {
  return value.toLocaleLowerCase(lang).normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/đ/g, "dj").replace(/ς/g, "σ").trim().replace(/\s+/gu, " ");
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" aria-hidden="true" className={styles.arrow}>
    <path d={diagonal ? "M5 19 19 5M6 5h13v13" : "M2 12h19m-8-8 8 8-8 8"}/>
  </svg>;
}

function Cross() {
  return <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M4 4l16 16M20 4 4 20"/>
  </svg>;
}

type PreviewProps = {
  right: HumanRightSummary;
  lang: Lang;
  title: string;
  openLabel: string;
  number?: string;
  className?: string;
  children: ReactNode;
  onNavigate?: (trigger: HTMLButtonElement) => void;
};

export function RightPreview({ right, lang, title, openLabel, number, children, className, onNavigate }: PreviewProps) {
  const heading = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  return <>
    <button ref={trigger} type="button" className={className} aria-haspopup="dialog"
      data-right={right.slug} onClick={() => dialog.current?.showModal()}>{children}</button>
    <dialog ref={dialog} aria-labelledby={heading} className={styles.preview}
      onClose={() => trigger.current?.focus({ preventScroll: true })}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) {
          event.currentTarget.close();
        }
      }}>
      <button type="button" className={styles.close} aria-label={labels[lang][2]} onClick={() => dialog.current?.close()}><Cross/></button>
      <span className={styles.kicker}>{title}{number && <bdi> / {number}</bdi>}</span>
      <h2 id={heading}>{right.title}</h2>
      {right.shortDescription && <p>{right.shortDescription}</p>}
      <a href={withLang("/ljudska-prava/" + right.slug, lang)} onClick={event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (trigger.current) onNavigate?.(trigger.current);
        dialog.current?.close();
      }}>{openLabel}<Arrow diagonal/></a>
    </dialog>
  </>;
}

type CatalogCopy = Pick<HumanRightsCopy, "rightsCatalogTitle" | "openRightLabel" | "noResultsTitle" | "noRightsTitle" | "noRightsCopy">;
type ReturnPosition = { query: string; slug: string; top: number; lang: Lang };

export function RightsCatalog({ lang, rights, copy }: { lang: Lang; rights: HumanRightSummary[]; copy: CatalogCopy }) {
  const [query, setQuery] = useState("");
  const [search, clear] = labels[lang];
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const index = useMemo(() => rights.map((right, i) => ({
    right, number: (i + 1).toLocaleString(lang, { minimumIntegerDigits: 2 }),
    text: normalize(right.title + " " + right.shortDescription, lang)
  })), [rights, lang]);
  const term = normalize(query, lang);
  const matches = term ? index.filter(item => item.text.includes(term)) : index;

  // Keep the filter and the exact reading position on this history entry only.
  function remember(trigger: HTMLButtonElement) {
    const rightsReturn = { query, slug: trigger.dataset.right, top: trigger.getBoundingClientRect().top, lang };
    window.history.replaceState({ ...window.history.state, rightsReturn }, "");
  }

  function updateQuery(value: string) {
    setQuery(value);
    if (window.history.state?.rightsReturn) {
      const state = { ...window.history.state };
      delete state.rightsReturn;
      window.history.replaceState(state, "");
    }
  }

  useEffect(() => {
    let frame = 0;
    let disposed = false;
    function restore() {
      const position: ReturnPosition | undefined = window.history.state?.rightsReturn;
      if (!position || position.lang !== lang || typeof position.query !== "string") return;
      setQuery(position.query);
      // Wait for native history scrolling, the filtered rows and the final font metrics.
      void document.fonts.ready.then(() => {
        if (disposed) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (input.current?.value !== position.query) return;
            const trigger = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-right]") ?? [])
              .find(row => row.dataset.right === position.slug);
            if (!trigger) return;
            trigger.focus({ preventScroll: true });
            window.scrollBy({ top: trigger.getBoundingClientRect().top - position.top, behavior: "instant" });
          });
        });
      });
    }
    restore();
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) restore(); };
    window.addEventListener("pageshow", onShow);
    return () => { disposed = true; window.removeEventListener("pageshow", onShow); cancelAnimationFrame(frame); };
  }, [lang]);

  return <section id="katalog-prava" className={styles.catalog} aria-labelledby="rights-heading">
    <div className={styles.head}>
      <h2 id="rights-heading">{copy.rightsCatalogTitle.replace(/\.+$/u, "")}<span aria-hidden="true">.</span></h2>
      {!!rights.length && <div className={styles.search} role="search" aria-label={search}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <input ref={input} type="search" aria-label={search} placeholder={search} value={query}
          onChange={e => updateQuery(e.currentTarget.value)} aria-controls="rights-list" />
        {query && <button type="button" aria-label={clear} onClick={() => { updateQuery(""); input.current?.focus(); }}><Cross/></button>}
      </div>}
    </div>
    <div role="status" className={matches.length ? styles.srOnly : styles.empty}>
      {rights.length === 0 ? <><h3>{copy.noRightsTitle}</h3><p>{copy.noRightsCopy}</p></>
        : matches.length ? copy.rightsCatalogTitle + " · " + matches.length.toLocaleString(lang) : copy.noResultsTitle}
    </div>
    <div className={styles.rows} id="rights-list" ref={list}>
      {matches.map(({ right, number }) => <RightPreview key={right.id} lang={lang} right={right}
        title={copy.rightsCatalogTitle} openLabel={copy.openRightLabel} className={styles.row}
        onNavigate={remember} number={number}>
        <span className={styles.number}>{number}</span>
        <strong>{right.title}</strong>
        {right.shortDescription && <span className={styles.description}>{right.shortDescription}</span>}
        <Arrow/>
      </RightPreview>)}
    </div>
  </section>;
}
