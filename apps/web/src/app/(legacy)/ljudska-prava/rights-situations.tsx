"use client";

import { useState, type KeyboardEvent } from "react";
import { EditorialPhoto } from "@/components/editorial-photo";
import { AiDisclosure } from "@/components/editorial-details";
import { RightPreview } from "@/components/rights-catalog";
import type { HumanRightSummary } from "@/lib/human-rights";
import type { Lang } from "@/lib/i18n";
import type { RightsPhoto } from "./rights-photos";
import styles from "./human-rights-intro.module.css";

export type Situation = {
  label: string;
  question: string;
  photo: RightsPhoto;
  rights: HumanRightSummary[];
  resource?: { title: string; href: string };
};

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <svg aria-hidden="true" width={diagonal ? 15 : 18} height={diagonal ? 15 : 18}
    viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={styles.arrow}>
    <path d={diagonal ? "M5 19 19 5M5 5h14v14" : "M2 12h19m-8-8 8 8-8 8"}/>
  </svg>;
}

function Collage({ photo, number, lang }: { photo: RightsPhoto; number: string; lang: Lang }) {
  return <figure className={styles.illustration}>
    <div className={styles.collage} aria-hidden="true">
      <div className={styles.sun} />
      <div className={styles.ring} />
      <div className={styles.texture} />
      {photo && <div className={styles.cut}>
        <EditorialPhoto alt="" src={photo.src} photo={photo.size} draggable={false}
          data-protected-media="true" decoding="async"/>
      </div>}
      <div className={styles.strip} />
      <div className={styles.cross}>+</div>
      <span dir="ltr">A / {number}</span>
    </div>
    {photo?.credit && <figcaption title={photo.fullCredit}>{photo.credit}</figcaption>}
    <AiDisclosure value={photo?.aiData} lang={lang} />
  </figure>;
}

export function RightsSituations({ lang, situations, heading, title, openLabel }: {
  lang: Lang; situations: Situation[]; heading: string; title: string; openLabel: string;
}) {
  const [active, setActive] = useState(4);
  const selected = situations[active];
  const number = (value: number) => value.toLocaleString(lang, { minimumIntegerDigits: 2 });
  const primary = selected.resource ? undefined : selected.rights[0];
  const related = selected.rights.slice(primary ? 1 : 0);
  const preview = { lang, title, openLabel };

  function handleKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const length = situations.length;
    const rtl = lang === "ar";
    let next: number;
    switch (event.key) {
      case "ArrowLeft": next = index + (rtl ? 1 : -1); break;
      case "ArrowRight": next = index + (rtl ? -1 : 1); break;
      case "Home": next = 0; break;
      case "End": next = length - 1; break;
      default: return;
    }
    event.preventDefault();
    next = (next + length) % length;
    setActive(next);
    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus({ preventScroll: true });
  }

  return <section id="prava-u-svakodnevnom-zivotu" aria-labelledby="rights-places" className={styles.section}>
    <div className={styles.places}>
      <h2 id="rights-places" className={styles.eyebrow}>{heading}</h2>
      <div role="group" aria-labelledby="rights-places" className={styles.choices}>
        {situations.map(({ label }, index) => <button key={label} type="button"
          aria-controls="rights-situation" aria-pressed={index === active} data-rights-place=""
          onKeyDown={event => handleKey(event, index)} onClick={() => setActive(index)}>{label}</button>)}
      </div>
    </div>
    <div className={styles.situation} id="rights-situation">
      <Collage key={active} photo={selected.photo} number={number(active + 1)} lang={lang}/>
      <div className={styles.situationText} key={selected.label}>
        <div className={styles.eyebrow}>
          <bdi dir="ltr">{number(active + 1)} / {number(situations.length)}</bdi> {selected.label}
        </div>
        <h3 className={styles.statement} data-rights-question="">{selected.question}</h3>
        {selected.resource ? (
          <a href={selected.resource.href} className={styles.primary}>{selected.resource.title}<Arrow diagonal/></a>
        ) : primary ? (
          <RightPreview {...preview} className={styles.primary} right={primary}>{primary.title}<Arrow key="go"/></RightPreview>
        ) : <a href="#katalog-prava" className={styles.primary}>{title}<Arrow/></a>}
        {related.length > 0 && <div className={styles.related}>
          {related.map(right => <RightPreview {...preview} className={styles.minorLink} key={right.slug}
            right={right}>{right.title}<Arrow key="go" diagonal/></RightPreview>)}
        </div>}
      </div>
    </div>
    <span className={styles.announcer} role="status" aria-atomic="true">{selected.question}</span>
  </section>;
}
