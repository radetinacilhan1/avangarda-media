import type { ReactNode } from "react";
import {
  getFrameworkLabel, getHumanRightsCopy, getLegalResourceTypeLabel,
  type HumanRightItem, type LegalResourceItem,
} from "@/lib/human-rights";
import { withLang, type Lang } from "@/lib/i18n";
import { formatDisplayDate } from "@/lib/strapi";
import { getRichTextHtml } from "@/lib/richtext";
import { OpenLeafBack } from "./open-leaf-back";
import styles from "./open-leaf.module.css";

const labels = {
  sr: ["Sadržaj", "Izvori i veze", "Oznake"],
  en: ["Contents", "Sources and links", "Tags"],
  tr: ["İçindekiler", "Kaynaklar ve bağlantılar", "Etiketler"],
  fr: ["Sommaire", "Sources et liens", "Mots-clés"],
  de: ["Inhalt", "Quellen und Links", "Schlagwörter"],
  es: ["Contenido", "Fuentes y enlaces", "Etiquetas"],
  el: ["Περιεχόμενα", "Πηγές και σύνδεσμοι", "Ετικέτες"],
  ar: ["المحتويات", "المصادر والروابط", "الوسوم"],
} satisfies Record<Lang, string[]>;

type Item = HumanRightItem | LegalResourceItem;
export type LeafAction = {
  title: string;
  description?: string;
  href?: string;
  download?: string;
};

const covers = {
  law: ["01", <path key="law" d="M4 3h16v18H4zM8 8h8M8 12h8M8 16h5"/>],
  international_document: ["02", <g key="globe"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.7" ry="10"/><path d="M2 12h20"/></g>],
  template: ["03", <path key="pen" d="M3 21 5 14 17 2l5 5L10 19ZM14 5l5 5M5 14l5 5"/>],
  right: ["04", <g key="right"><circle cx="12" cy="7.5" r="4.5"/><path d="M3 21a9 7 0 0 1 18 0"/></g>],
  other: ["", <path key="file" d="M5 2h9l5 5v15H5zM14 2v5h5M9 12h6m-6 4h4"/>],
} as const;

function Icon({ type }: { type: "down" | "download" | "external" | "back" }) {
  const path = {
    down: "m5 9 7 7 7-7",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    external: "M4 20 20 4M5 4h15v15",
    back: "M21 12H3m7-7-7 7 7 7",
  };
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.6" aria-hidden="true" className={type === "back" || type === "external" ? styles.direction : undefined}>
    <path d={path[type]}/>
  </svg>;
}

function Resource({ row, external = false }: { row: LeafAction; external?: boolean }) {
  const body = <span><strong>{row.title}</strong>{row.description && <span>{row.description}</span>}</span>;
  if (!row.href) return <div className={styles.resource}>{body}</div>;
  const newTab = external && !row.download;
  return <a className={styles.resource} href={row.href} download={row.download}
    target={newTab ? "_blank" : undefined} rel={newTab ? "noopener noreferrer" : undefined}>
    {body}<Icon type={row.download ? "download" : "external"}/>
  </a>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.group}><h2 className={styles.label}>{title}</h2>{children}</section>;
}

export function OpenLeaf({ item, lang, actions = [] }: { item: Item; lang: Lang; actions?: LeafAction[] }) {
  const copy = getHumanRightsCopy(lang);
  const [contents, sources, tags] = labels[lang];
  const right = "relatedLegalResources" in item;
  const listTitle = right ? copy.humanRightsLabel : copy.legalCompassLabel;
  const list = withLang(right ? "/ljudska-prava#katalog-prava" : "/pravni-kompas", lang);
  const type = right ? "right" : item.type;
  const kind = type === "law" || type === "international_document" || type === "template" || type === "right" ? type : "other";
  const [index, symbol] = covers[kind];
  const typeName = right ? listTitle : getLegalResourceTypeLabel(item.type, lang) || item.type;
  const metadata = right ? [typeName] : [typeName, getFrameworkLabel(item.countryOrFramework, lang), item.legalArea];
  const number = (i: number) => i.toLocaleString(lang, { minimumIntegerDigits: 2 });

  // A right may have both an editorial text and a shorter definition.
  const fields = right ? [
    [copy.whatItMeansLabel, item.whatItMeans, item.body],
    [copy.whyItMattersLabel, item.whyItMatters],
    [copy.everydayExamplesLabel, item.everydayExamples],
    [copy.legalBasisLabel, item.legalBasis],
    [copy.serbiaFrameworkLabel, item.serbiaFramework],
    [copy.internationalFrameworkLabel, item.internationalFramework],
  ] : [
    [item.legalArea || typeName, item.body],
    [copy.whatIsThisForLabel, item.whatIsThisFor === item.body ? "" : item.whatIsThisFor],
    [copy.whoCanUseItLabel, item.whoCanUseIt],
    [copy.whenToUseItLabel, item.whenToUseIt],
  ];
  const sections = fields.map(([title, ...bodies]) => ({
    title, bodies: [...new Set(bodies.filter(value => value.trim()))],
  })).filter(section => section.bodies.length);
  const relations = right ? item.relatedLegalResources : item.relatedHumanRights;
  const hasSources = actions.length || relations.length || item.relatedArticles.length ||
    item.relatedTopics.length || item.relatedLocations.length || (!right && item.tags.length);
  const note = <div className={styles.notice}>
    <strong>{copy.disclaimerCompact}</strong><p>{copy.disclaimer}</p>
  </div>;

  return <main className={`site-main ${styles.paper}`} data-open-leaf={kind}>
    <div className={styles.page}>
      <nav aria-label={listTitle} className={styles.bar}>
        <OpenLeafBack href={list}><Icon type="back"/>{listTitle}</OpenLeafBack>
        {!!hasSources && !!sections.length && <a href="#readingLinks" className={styles.jump}>{sources}<Icon type="down"/></a>}
      </nav>
      <header className={styles.lead}>
        <div>
          <div className={styles.label} data-legal-type={type}>{metadata.filter(Boolean).join(" / ")}</div>
          <h1>{item.title}{!/[.!?؟…]$/u.test(item.title.trim()) && <span aria-hidden="true">.</span>}</h1>
          {item.shortDescription && <p>{item.shortDescription}</p>}
        </div>
        <div className={styles.spine} aria-hidden="true">
          <div className={styles.cover}>
            <div dir="ltr">Avangarda <b>{index}</b></div>
            <svg width="68" height="68" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.05">{symbol}</svg>
            <div>{right && lang === "sr" && item.iconLabel ? item.iconLabel : typeName}</div>
          </div>
        </div>
      </header>

      <div className={sections.length ? styles.desk : styles.linksOnly}>
        {!!sections.length && <nav aria-label={contents} className={styles.chapters}>
          <h2 className={styles.label}>{contents}</h2>
          {sections.map(({title}, i) => (
            <a key={i} href={`#sect${i}`}>
              <small>{number(i + 1)}</small><span>{title}</span><Icon type="down"/>
            </a>
          ))}
        </nav>}

        {!!sections.length && <div className={styles.reading}>
          {sections.map(({title, bodies}, i) => <section key={i} id={`sect${i}`} tabIndex={-1} aria-labelledby={`heading${i}`}>
            <div aria-hidden="true" className={styles.label}>§ {number(i + 1)}</div>
            <h2 id={`heading${i}`}>{title}</h2>
            {bodies.map((body, j) => <div key={j} className={styles.rich} dangerouslySetInnerHTML={{
              __html: getRichTextHtml(body, { lang, imageCredits: [], bodyImages: [] }),
            }}/>)}
          </section>)}
          {note}
        </div>}

        {!!hasSources && <aside className={styles.sources} id="readingLinks" tabIndex={-1} aria-label={sources}>
          {!!actions.length && <Group title={copy.legalCompassLabel}>
            {actions.map((row, i) => <Resource row={row} key={i} external/>)}
          </Group>}
          {!!relations.length && <Group title={right ? copy.relatedResourcesLabel : copy.connectedRightsLabel}>
            {relations.map(row => <Resource key={row.slug} row={{
              title: row.title, description: row.shortDescription,
              href: withLang(`/${right ? "pravni-kompas" : "ljudska-prava"}/${row.slug}`, lang),
            }}/>)}
          </Group>}
          {!!item.relatedArticles.length && <Group title={copy.relatedArticlesLabel}>
            {item.relatedArticles.map(row => <Resource key={row.slug} row={{
              title: row.title, description: row.publishedAt && formatDisplayDate(row.publishedAt, lang),
              href: withLang(`/a/${row.slug}`, lang),
            }}/>)}
          </Group>}
          {!!item.relatedTopics.length && <Group title={copy.relatedTopicsLabel}>
            {item.relatedTopics.map(row => <Resource key={row.slug} row={{ title: row.name, href: withLang(`/topic/${row.slug}`, lang) }}/>)}
          </Group>}
          {!!item.relatedLocations.length && <Group title={copy.relatedLocationsLabel}>
            {item.relatedLocations.map(row => <Resource key={row.slug} row={{
              title: row.name, href: withLang(`/mapa?location=${row.slug}`, lang),
            }}/>)}
          </Group>}
          {!right && !!item.tags.length && <Group title={tags}>
            {item.tags.map(tag => <Resource key={tag.slug} row={{
              title: tag.name, href: withLang(`/search?q=${encodeURIComponent(tag.name)}#results`, lang),
            }}/>)}
          </Group>}
        </aside>}
        {!sections.length && note}
      </div>
    </div>
  </main>;
}
