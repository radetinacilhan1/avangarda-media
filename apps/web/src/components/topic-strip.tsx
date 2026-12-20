"use client";

import { useEffect, useRef, useState } from "react";
import { topicCopy, topicCovers, topicKey, type TopicItem } from "@/lib/kolaz-topics";
import type { Lang } from "@/lib/i18n";
import styles from "./kolaz.module.css";

type Props = { items: TopicItem[]; lang: Lang; label: string };

export function HomeTopicStrip({ items, lang, label }: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [all, close, find, empty] = topicCopy[lang];
  const term = topicKey(query, lang);
  const matches = term ? items.filter(item => topicKey(item.name, lang).includes(term)) : items;

  function dismiss() {
    setOpen(false);
    setQuery("");
    toggle.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    input.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.isComposing) {
        event.preventDefault();
        dismiss();
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

  if (!items.length) return null;
  return (
    <div className={styles.frame}>
      <section className={styles.topics} aria-labelledby="topics-title" data-kolaz-topics="">
        <div className={styles.heading}>
          <h2 className={styles.label} id="topics-title">{label}</h2>
          <button ref={toggle} type="button" aria-expanded={open} aria-controls="topic-directory"
            onClick={() => open ? dismiss() : setOpen(true)}>
            <span>{open ? close : `${all} (${items.length})`}</span><i aria-hidden="true" />
          </button>
        </div>
        <div className={styles.covers}>
          {topicCovers(items).map(({ art, name, href, slug }) => (
            <a key={slug} href={href} className={styles.cover} data-art={art}>
              <span className={styles.art} aria-hidden="true">
                <span className={styles.sprite} style={{ backgroundImage: `url(/kolaz/ilustracije/${art}.webp)` }} />
              </span>
              <span className={styles.caption}>{name}</span>
            </a>
          ))}
        </div>
        <div id="topic-directory" className={styles.directory} hidden={!open}>
          <div className={styles.finder}>
            <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 6 6"/>
            </svg>
            <input ref={input} type="search" id="topic-search" autoComplete="off" aria-label={find}
              placeholder={find} value={query} onChange={event => setQuery(event.target.value)} />
            <output htmlFor="topic-search" aria-live="polite">{matches.length} / {items.length}</output>
          </div>
          <ul>{matches.map(item => <li key={item.slug}><a href={item.href}>{item.name}</a></li>)}</ul>
          {!matches.length && <p role="status">{empty}</p>}
        </div>
      </section>
    </div>
  );
}
