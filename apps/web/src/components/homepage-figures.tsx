"use client";

import { useState, type CSSProperties } from "react";
import { AiDisclosure } from "@/components/editorial-details";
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
  method?: string; note?: string;
  id: string; topic: string; title: string; region?: string; year?: string; date?: string;
  period?: string; aiData?: unknown;
  description: string; source: string; sourceUrl?: string; href?: string;
  value: ReturnType<typeof figureValue>;
};

function Arrow({ external = false }: { external?: boolean }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={external ? "M5 19 19 5M5 5h14v14" : "M4 12h16M13 5l7 7-7 7"} />
  </svg>;
}

const remainder = {
  sr: "Preostalo", en: "Remaining", fr: "Reste", tr: "Kalan", de: "Rest",
  es: "Restante", el: "Υπόλοιπο", ar: "المتبقي"
} satisfies Record<Lang, string>;

function segmentColor(index: number) {
  return ["var(--highlight)", "currentColor", "#a6a599", "#bf9025", "#7c776d"][index % 5];
}

function Graphic({ data, lang, unit }: { data: FigureGraphic; lang: Lang; unit: string }) {
  if (data.type === "percent") {
    const count = Math.floor(data.percent);
    return (
      <div className={styles.tally} aria-hidden="true">
        {Array.from({ length: 100 }, (_, index) => (
          <i key={index} className={index < count ? styles.filled : undefined}>
            {index === count && count !== data.percent ? <span style={{ width: Number(((data.percent - count) * 100).toFixed(10)) + "%" }} /> : null}
          </i>
        ))}
      </div>
    );
  }
  if (data.type === "ring") {
    return <div className={styles.ring}>
      <svg viewBox="0 0 110 110" aria-hidden="true" fill="none" strokeWidth="10">
        <circle cx="55" cy="55" r="50" stroke="var(--line)" />
        <circle cx="55" cy="55" r="50" stroke="var(--highlight)" transform="rotate(-90 55 55)"
          pathLength="100" strokeDasharray={data.amount + " 100"} />
      </svg>
      <span><bdi dir="ltr" style={{ "--digits": data.remainder.length } as CSSProperties}>{data.remainder}</bdi>
        <small>{remainder[lang]}</small></span>
    </div>;
  }
  if (data.type === "compare" || data.type === "means") {
    const rows = data.type === "compare" ? data.rows : [
      { name: data.period, value: data.mean, start: 0, width: Math.min(1, data.ratio) * 100 },
      { name: data.year, value: data.current, start: 0, width: Math.min(1, 1 / data.ratio) * 100 }
    ];
    return <div className={styles.comparison}>
      {rows.map(row => <div key={row.name}>
        <div><bdi>{row.name}</bdi><bdi dir="ltr">{row.value} {unit}</bdi></div>
        <div aria-hidden="true" className={styles.scale}>
          <i style={{ left: row.start + "%", width: row.width + "%" }} />
        </div>
      </div>)}
    </div>;
  }
  if (data.type === "share") {
    return <div className={styles.shares}>
      <div className={styles.strip} aria-hidden="true">
        {data.rows.map((row, i) => <i key={row.name} style={{ width: row.width + "%", background: segmentColor(i) }} />)}
      </div>
      {data.rows.map((row, i) => <div key={row.name} className={styles.legend}>
        <i aria-hidden="true" style={{ background: segmentColor(i) }} />
        <span><bdi>{row.name}</bdi><small dir="ltr">{row.value}</small></span>
        <bdi dir="ltr">{row.share}</bdi>
      </div>)}
    </div>;
  }
  const rows = data.type === "sum" ? data.rows : [
    { name: lang === "sr" ? "Fejsbuk" : "Facebook", value: data.facebook },
    { name: lang === "sr" ? "Tviter" : "Twitter", value: data.twitter }
  ];
  return <div className={styles.parts}>
    {rows.map(row => <div key={row.name}>
      <bdi>{row.name}</bdi>
      <b dir="ltr" style={{ "--digits": row.value.length } as CSSProperties}>{row.value}</b>
    </div>)}
  </div>;
}

const details = {
  sr: ["Obrada", "Napomena"], en: ["Method", "Note"], tr: ["Yöntem", "Not"],
  fr: ["Méthode", "Note"], de: ["Methode", "Hinweis"], es: ["Método", "Nota"],
  el: ["Μεθοδολογία", "Σημείωση"], ar: ["المنهجية", "ملاحظة"]
} satisfies Record<Lang, string[]>;

export function HomepageFigures({ items, title, lang, variant = "homepage" }: {
  items: Figure[]; title: string; lang: Lang; variant?: "homepage" | "section" | "article";
}) {
  const [active, setActive] = useState<string>();
  const item = items.find(row => row.id === active) ?? items[0];
  if (!item) return null;
  const [choose, sourceLabel, context] = copy[lang];
  const { number, prefix, unit, compact, separator, graphic } = item.value;
  const size = Math.max(1, Array.from(number).length + (compact ? (separator.length + unit.length) * .8 : 0) + (prefix === "%" ? .8 : 0));
  const source = item.source || sourceLabel;
  const sourceTitle = [source, item.date].filter(Boolean).join(", ");
  const heading = variant === "article" ? title : ({ tr: "Hikâyeyi açan sayılar", fr: "Les chiffres qui ouvrent le récit", de: "Zahlen, die die Geschichte öffnen" } as Partial<Record<Lang, string>>)[lang] || title;

  return (
    <section className={styles.frame} data-home-figures={variant === "homepage" ? "" : undefined}
      data-figures={variant === "homepage" ? undefined : variant}>
      <div className={styles.header}>
        <h2>{heading.replace(/\.$/, "")}<span aria-hidden="true">.</span></h2>
        <div className={styles.options} role="group" aria-label={choose}>
          {items.map(row => (
            <button key={row.id} type="button" aria-pressed={row.id === item.id} title={row.title}
              onClick={() => setActive(row.id)}>{row.topic}</button>
          ))}
        </div>
      </div>
      <div className={styles.focus} aria-live="polite" aria-atomic="true" data-graphic={graphic?.type} key={item.id}>
        <div className={styles.content}>
          <div className={styles.amount}>
            {item.region || item.period || item.year ? (
              <span className={styles.meta}>
                {item.region}{item.region && (item.period || item.year) ? "\u00a0 / \u00a0" : null}
                {item.period ? <bdi>{item.period}</bdi> : item.year ? <time dateTime={item.year} title={item.date}>{item.year}{lang === "sr" ? "." : null}</time> : null}
              </span>
            ) : null}
            <div className={styles.value} style={{ "--length": size } as CSSProperties}>
              {prefix && prefix !== "%" && <span>{prefix}</span>}
              <bdi dir={/\p{L}/u.test(number) ? "auto" : "ltr"}>
                {prefix === "%" && <small>{prefix}</small>}{number}
                {compact && unit && <small>{separator}{unit}</small>}
              </bdi>
              {!compact && unit ? <span>{unit}</span> : null}
            </div>
          </div>
          {variant !== "homepage" && <h3>{item.title}</h3>}
          <p>{item.description}</p>
          {item.source || item.sourceUrl || item.href || item.aiData ? (
            <div className={styles.links}>
              <div>
              {item.sourceUrl ? (
                <a className={styles.source} href={item.sourceUrl} target="_blank" rel="noopener noreferrer"
                  aria-label={sourceLabel + ", " + sourceTitle} title={sourceTitle}>{source}<Arrow external /></a>
              ) : item.source ? <span className={styles.source}>{source}</span> : null}
              {variant !== "homepage" && item.date && <time className={styles.source}>{item.date}</time>}
              <AiDisclosure value={item.aiData} lang={lang} />
              </div>
              {item.href && <a href={item.href} aria-label={context + ", " + item.topic}>{context}<Arrow /></a>}
            </div>
          ) : null}
        </div>
        {graphic && <Graphic data={graphic} lang={lang} unit={unit} />}
        {(item.method || item.note) && <div className={styles.details}>
          {[item.method, item.note].map((text, index) => text && <details key={index}>
            <summary>{details[lang][index]}</summary><p>{text}</p>
          </details>)}
        </div>}
      </div>
    </section>
  );
}
