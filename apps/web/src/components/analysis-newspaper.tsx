"use client";

import { useMemo, useState } from "react";
import { getSectionLabel, withLang, type Lang } from "@/lib/i18n";
import { readerPageCopy } from "@/lib/reader-page-copy";
import type { SectionStory } from "@/lib/section-stories";
import { EditorialPhoto } from "./editorial-photo";
import { SectionTitle } from "./section-title";
import styles from "./analysis-newspaper.module.css";

const labels = {
  sr: ["Izbor redakcije", "Brojevi", "Sve analize", "Još analiza", "Rezultati", "Naslov, autor ili tema", "Sve teme", "Poništi filtere", "Nema rezultata za ovaj izbor."],
  en: ["Editor’s choice", "Figures", "All analyses", "More analyses", "Results", "Title, author or topic", "All topics", "Clear filters", "No matching stories."],
  tr: ["Editörün seçimi", "Rakamlar", "Tüm analizler", "Daha fazla analiz", "Sonuçlar", "Başlık, yazar veya konu", "Tüm konular", "Filtreleri temizle", "Eşleşen yazı bulunamadı."],
  fr: ["Choix de la rédaction", "Chiffres", "Toutes les analyses", "Autres analyses", "Résultats", "Titre, auteur ou sujet", "Tous les sujets", "Effacer les filtres", "Aucun résultat pour cette recherche."],
  de: ["Auswahl der Redaktion", "Zahlen", "Alle Analysen", "Weitere Analysen", "Ergebnisse", "Titel, Autor oder Thema", "Alle Themen", "Filter löschen", "Keine passenden Beiträge gefunden."],
  es: ["Selección editorial", "Cifras", "Todos los análisis", "Más análisis", "Resultados", "Título, autor o tema", "Todos los temas", "Borrar filtros", "No hay resultados para esta selección."],
  el: ["Επιλογή σύνταξης", "Αριθμοί", "Όλες οι αναλύσεις", "Περισσότερες αναλύσεις", "Αποτελέσματα", "Τίτλος, συντάκτης ή θέμα", "Όλα τα θέματα", "Καθαρισμός φίλτρων", "Δεν υπάρχουν αποτελέσματα."],
  ar: ["اختيار التحرير", "الأرقام", "كل التحليلات", "المزيد من التحليلات", "النتائج", "العنوان أو الكاتب أو الموضوع", "كل المواضيع", "مسح الفلاتر", "لا توجد نتائج مطابقة."]
} satisfies Record<Lang, string[]>;

function normalize(value: string, lang: Lang) {
  return value.toLocaleLowerCase(lang).normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/đ/g, "dj").replace(/ς/g, "σ").trim().replace(/\s+/g, " ");
}

function Photo({ story, lead, small }: { story: SectionStory; lead?: boolean; small?: boolean }) {
  if (!story.image) return null;
  return <a className={styles.photo} href={story.href} aria-label={story.title}>
    <EditorialPhoto src={(small && story.thumbnail) || story.image} alt={story.alt} photo={story.photo}
      loading={lead ? "eager" : "lazy"} fetchPriority={lead ? "high" : undefined}
      data-protected-media="true" draggable={false} />
  </a>;
}

function Credit({ story, portrait }: { story: SectionStory; portrait?: boolean }) {
  return <div className={styles.credit}>
    {story.authors.map(person => <span key={person.id}>
      {portrait && person.portrait && <EditorialPhoto src={person.portrait} alt="" width={34} height={34}/>}
      {person.href ? <a href={person.href}>{person.name}</a> : <bdi>{person.name}</bdi>}
    </span>)}
    {story.date && <time>{story.date}</time>}
  </div>;
}

function Brief({ story, small }: { story: SectionStory; small?: boolean }) {
  return <article className={styles.brief} data-analysis-id={story.id}>
    <Photo story={story} small={small}/>
    <div>
      {story.topics?.length ? <span className={styles.cap}>{story.topics[0]}</span> : null}
      <h3><a href={story.href}>{story.title}</a></h3>
      <Credit story={story}/>
    </div>
  </article>;
}

const batch = 6;

export function AnalysisNewspaper({ stories, lang, figures }: {
  stories: SectionStory[]; lang: Lang; figures: React.ReactNode;
}) {
  const [choice, numbers, all, more, results, search, any, clear, noMatch] = labels[lang];
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [limit, setLimit] = useState(batch);
  const [lead, ...others] = stories.slice(0, 3);
  const topics = useMemo(() => [...new Set(stories.flatMap(s => s.topics || []))]
    .sort((a, b) => a.localeCompare(b, lang)), [lang, stories]);
  const term = normalize(query, lang);
  const searching = !!term || !!topic;
  const matches = useMemo(() => {
    const featured = new Set(stories.slice(0,3).map(s => s.id));
    return stories.filter(story => {
      if (!term && !topic) return !featured.has(story.id);
      if (topic && !story.topics?.includes(topic)) return false;
      return !term || normalize([story.title, ...story.authors.map(a => a.name), ...(story.topics || [])].join(" "), lang).includes(term);
    });
  }, [lang, stories, term, topic]);
  return <div className={styles.page} data-analysis-newspaper="">
    <div className={styles.paper}>
      <section className={styles.inner}>
        <div className={styles.heading}>
          <SectionTitle title={getSectionLabel("analysis", lang)} />
          {lead && <span className={styles.cap}>{choice}</span>}
        </div>
        {lead ? <div className={styles.newspaper}>
          <article className={styles.lead} data-analysis-id={lead.id}>
            {lead.topics?.length ? <span className={styles.cap}>{lead.topics.join(" / ")}</span> : null}
            <h2><a href={lead.href}>{lead.title}</a></h2>
            <Photo story={lead} lead/>
            {lead.intro && <p>{lead.intro}</p>}
            <Credit story={lead} portrait/>
          </article>
          {!!others.length && <div className={styles.secondary}>
            {others.map(story => <Brief story={story} key={story.id}/>)}
          </div>}
        </div> : <p>{readerPageCopy[lang].empty} <a href={withLang("/archive", lang)}>{readerPageCopy[lang].archive}</a></p>}
      </section>
    </div>
    <div className={styles.inner}>
      <nav className={styles.jumps} aria-label={getSectionLabel("analysis", lang)}>
        {figures && <a href="#signals">{numbers} ↓</a>}
        {lead && <a href="#archive">{all} ↓</a>}
      </nav>
      {figures && <div id="signals" className={styles.part}>{figures}</div>}
      {lead && <section id="archive" className={styles.part}>
        <div className={styles.heading}>
          <h2>{searching ? results : more}<span aria-hidden="true">.</span></h2>
          <div className={styles.search}>
            <label>
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
              <input type="search" aria-label={search} placeholder={search} value={query}
                onChange={e=>{setQuery(e.target.value);setLimit(batch);}} />
            </label>
            <select aria-label={any} value={topic} onChange={e=>{setTopic(e.target.value);setLimit(batch);}}>
              <option value="">{any}</option>
              {topics.map(t=><option value={t} key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        {searching && <div className={styles.reset}>
          <span role="status">{results} · {matches.length.toLocaleString(lang)}</span>
          <button onClick={()=>{setQuery("");setTopic("");setLimit(batch);}}>{clear} ×</button>
        </div>}
        <div className={styles.rows}>
          {matches.slice(0,limit).map(story=><Brief story={story} small key={story.id}/>)}
        </div>
        {!matches.length && (searching ? <p>{noMatch}</p> :
          <a href={withLang("/archive", lang)}>{readerPageCopy[lang].archive} ↗</a>)}
        {matches.length > limit && <button className={styles.more} onClick={()=>setLimit(limit+batch)}>{more} ＋</button>}
      </section>}
    </div>
  </div>;
}
