"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import mast from "./masthead.module.css";

function SearchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round">
      <circle cx="10.5" cy="10.5" r="7.1" /><path d="m16 16 5 5" />
    </svg>
  );
}

type SearchProps = { lang: Lang; label: string; placeholder: string; query: string };

export function MastheadSearch({ lang, label, placeholder, query }: SearchProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    field.current?.focus();
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <div className={mast.drop} ref={root}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          event.preventDefault();
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <button type="button" ref={toggle} className={mast.searchButton} data-search-toggle
        aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>
        <SearchIcon />{label}
      </button>
      <div id={panelId} className={`${mast.menu} ${mast.searchBox}`} hidden={!open}>
        <form action="/search" role="search" method="get" autoComplete="off">
          <input type="hidden" name="lang" value={lang} />
          <input ref={field} type="search" name="q" autoComplete="off" spellCheck={false}
            defaultValue={query} placeholder={placeholder} aria-label={placeholder} required />
          <button type="submit" aria-label={label}><SearchIcon /></button>
        </form>
      </div>
    </div>
  );
}
