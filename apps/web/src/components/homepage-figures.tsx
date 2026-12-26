"use client";

import { useState, type CSSProperties } from "react";
import type { FigureGraphic, figureValue } from "@/lib/homepage-figures";
import type { Lang } from "@/lib/i18n";
import styles from "./homepage-numbers.module.css";

const copy = {
  sr: ["Izbor podatka", "Izvor", "Uz priču"],
  en: ["Select a figure", "Source", "Related story"],
  tr: ["Veri seç", "Kaynak", "İlgili haber"],
  fr: ["Choisir une donnée", "Source", "Article associé"],
  de: ["Zahl auswählen", "Quelle", "Zum Beitrag"],
  es: ["Elegir dato", "Fuente", "Historia relacionada"],
  el: ["Επιλογή στοιχείου", "Πηγή", "Σχετικό άρθρο"],
  ar: ["اختر الرقم", "المصدر", "القصة ذات الصلة"]
} satisfies Record<Lang, string[]>;

type Figure = {
  id: string; topic: string; title: string; region?: string; year?: string; date?: string;
  description: string; source: string; sourceUrl?: string; href?: string;
  value: ReturnType<typeof figureValue>;
};

function Arrow({ external = false }: { external?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={external ? "M5 19 19 5M5 5h14v14" : "M4 12h16M13 5l7 7-7 7"} />
  </svg>;
}

function Graphic({ data, lang }: { data: FigureGraphic; lang: Lang }) {
  if (data.type === "percent") {
    const count = Math.floor(data.percent);
    return (
      <div className={styles.tally} aria-hidden="true">
        {Array.from({ length: 100 }, (_, index) => (
          <i key={index} className={index < count ? styles.filled : undefined}>
            {index === count && count !== data.percent ? <span style={{ width: (data.percent - count) * 100 + "%" }} /> : null}
          </i>
        ))}
      </div>
    );
  }
  if (data.type === "means") {
    const { period, year, current, mean, ratio } = data;
    return (
      <div className={styles.means}>
        <div><bdi dir="ltr">{period}</bdi><bdi dir="ltr">{mean} °C</bdi></div>
        <i style={{ width: Math.min(1, ratio) * 100 + "%" }} />
        <div>{year}<bdi dir="ltr">{current} °C</bdi></div>
        <i style={{ width: Math.min(1, 1 / ratio) * 100 + "%" }} />
      </div>
    );
  }
  return (
    <div className={styles.parts}>
      <span>{lang === "sr" ? "Fejsbuk" : "Facebook"}</span><b dir="ltr">{data.facebook}</b>
      <span>{lang === "sr" ? "Tviter" : "Twitter"}</span><b dir="ltr">{data.twitter}</b>
    </div>
  );
}

export function HomepageFigures({ items, title, lang }: { items: Figure[]; title: string; lang: Lang }) {
  const [active, setActive] = useState<string>();
  const item = items.find(row => row.id === active) ?? items[0];
  if (!item) return null;
  const [choose, sourceLabel, context] = copy[lang];
  const { number, prefix, unit, compact, separator, graphic } = item.value;
  const size = Array.from(number).length + (compact ? (prefix.length + unit.length) * .7 : 0);
  const split = item.description.search(/(?<=[\p{L}]["»”]?[.!?])\s+(?=[\p{Lu}\p{Script=Arabic}])/u);
  const source = item.source || sourceLabel;
  const sourceTitle = [source, item.date].filter(Boolean).join(", ");
  const heading = ({ tr: "Hikâyeyi açan sayılar", fr: "Les chiffres qui ouvrent le récit", de: "Zahlen, die die Geschichte öffnen" } as Partial<Record<Lang, string>>)[lang] || title;

  return (
    <section className={styles.frame} data-home-figures="">
      <div className={styles.header}>
        <h2>{heading}</h2>
        <div className={styles.options} role="group" aria-label={choose}>
          {items.map(row => (
            <button key={row.id} type="button" aria-pressed={row.id === item.id} title={row.title}
              onClick={() => setActive(row.id)}>{row.topic}</button>
          ))}
        </div>
      </div>
      <div className={styles.focus} aria-live="polite" aria-atomic="true" data-graphic={graphic?.type}>
        <div className={styles.content} key={item.id}>
          <div className={styles.amount}>
            {item.region || item.year ? (
              <span className={styles.meta}>
                {item.region}{item.region && item.year ? "\u00a0 / \u00a0" : null}
                {item.year ? <time dateTime={item.year} title={item.date}>{item.year}{lang === "sr" ? "." : null}</time> : null}
              </span>
            ) : null}
            <div className={styles.value} style={{ "--length": size } as CSSProperties}>
              <bdi dir={/\p{L}/u.test(number) ? "auto" : "ltr"}>
                {prefix && <small>{prefix}</small>}{number}
                {compact && unit && <small>{separator}{unit}</small>}
              </bdi>
              {!compact && unit ? <span>{unit}</span> : null}
            </div>
          </div>
          <p>{split > 0 ? <>{item.description.slice(0, split)}<span>{item.description.slice(split)}</span></> : item.description}</p>
          {item.source || item.sourceUrl || item.href ? (
            <div className={styles.links}>
              {item.sourceUrl ? (
                <a className={styles.source} href={item.sourceUrl} target="_blank" rel="noopener noreferrer"
                  aria-label={sourceLabel + ", " + sourceTitle} title={sourceTitle}>{source}<Arrow external /></a>
              ) : item.source ? <span className={styles.source}>{source}</span> : null}
              {item.href && <a href={item.href} aria-label={context + ", " + item.topic}>{context}<Arrow /></a>}
            </div>
          ) : null}
        </div>
        {graphic && <Graphic data={graphic} lang={lang} />}
      </div>
    </section>
  );
}
