"use client";

import { useEffect, useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { getLanguageDirection, type Lang } from "@/lib/i18n";
import { getStoryMapCopy, type StoryMapData } from "@/lib/story-map";
import { mapLabels } from "@/lib/story-map-copy";
import { summarizeMapStories, type StoryMapAuthor, type StoryMapFigure } from "@/lib/story-map-markers";
import { Figure, figures, Icon } from "./story-map-art";
import styles from "./story-map-author-dialog.module.css";

const captions: Record<Lang, [string, string, string]> = {
  sr: ["Likovi autora", "Lik označava mesta o kojima autor piše. Ne prikazuje gde se autor nalazi.", "Prikaži radove na mapi"],
  en: ["Author characters", "The character marks places the author writes about. The author’s location stays private.", "Show work on the map"],
  tr: ["Yazar karakterleri", "Karakter, yazarın hakkında yazdığı yerleri işaretler. Yazarın konumu gizli kalır.", "Yazıları haritada göster"],
  fr: ["Personnages des auteurs", "Le personnage indique les lieux évoqués par l’auteur. Sa position reste privée.", "Afficher les articles sur la carte"],
  de: ["Autorenfiguren", "Die Figur markiert Orte, über die der Autor schreibt. Sein Standort bleibt privat.", "Beiträge auf der Karte anzeigen"],
  es: ["Personajes de los autores", "El personaje marca los lugares sobre los que escribe el autor. Su ubicación se mantiene en privado.", "Mostrar trabajos en el mapa"],
  el: ["Φιγούρες συντακτών", "Η φιγούρα δείχνει τα μέρη για τα οποία γράφει ο συντάκτης. Η τοποθεσία του παραμένει ιδιωτική.", "Προβολή άρθρων στον χάρτη"],
  ar: ["شخصيات الكتّاب", "تُشير الشخصية إلى الأماكن التي يكتب عنها الكاتب. يبقى موقعه الفعلي خاصًا.", "عرض الأعمال على الخريطة"],
};

const fields: Record<Lang, [string, string, string]> = {
  sr: ["Rubrika", "Tema", "Autor"],
  en: ["Section", "Topic", "Author"],
  tr: ["Bölüm", "Konu", "Yazar"],
  fr: ["Rubrique", "Thème", "Auteur"],
  de: ["Rubrik", "Thema", "Autor"],
  es: ["Sección", "Tema", "Autor"],
  el: ["Ενότητα", "Θέμα", "Συγγραφέας"],
  ar: ["القسم", "الموضوع", "الكاتب"],
};

type DialogProps = {
  lang: Lang;
  title: string;
  children: ReactNode;
  onClose: () => void;
};

type AuthorProps = {
  lang: Lang;
  authors: StoryMapAuthor[];
  initialId: string;
  figureFor: (author: StoryMapAuthor) => StoryMapFigure;
  onChoose: (author: StoryMapAuthor, figure: StoryMapFigure) => void;
  onApply: (author: StoryMapAuthor) => void;
  onClose: () => void;
};

function onBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientX < rect.left || event.clientX > rect.right ||
    event.clientY < rect.top || event.clientY > rect.bottom;
}

export function StoryMapDialog({ lang, title, children, onClose }: DialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const titleId = useId();
  const copy = getStoryMapCopy(lang);
  const dir = getLanguageDirection(lang);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  function dismiss() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog ref={dialog} className={styles.dialog} dir={dir} aria-labelledby={titleId}
      onKeyDown={event => event.stopPropagation()}
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onPointerDown={event => { backdropPress.current = onBackdrop(event); }}
      onClick={event => { if (backdropPress.current && onBackdrop(event)) dismiss(); }}>
      <button className={styles.close} aria-label={copy.closeLabel} type="button" onClick={dismiss}>
        <Icon name="close" />
      </button>
      <span className={styles.eyebrow}>{copy.label}</span>
      <h2 id={titleId} className={styles.title}>{title}</h2>
      {children}
    </dialog>
  );
}

function Action({ lang, onActivate, text, clear }: {
  lang: Lang; onActivate: () => void; text: string; clear?: boolean;
}) {
  return (
    <button className={clear ? styles.clear : styles.apply} type="button" onClick={event => {
      event.currentTarget.closest("dialog")?.close();
      onActivate();
    }}>
      {text} {!clear && <Icon name={getLanguageDirection(lang) === "rtl" ? "prev" : "next"} />}
    </button>
  );
}

export function StoryMapAuthorDialog({ lang, authors, initialId, figureFor, onChoose, onApply, onClose }: AuthorProps) {
  const [authorId, setAuthorId] = useState(initialId);
  const author = authors.find(a => a.id === authorId) || authors[0];
  const chosen = author && figureFor(author);
  const [title, explanation, show] = captions[lang];
  const labels = mapLabels(lang);
  return (
    <StoryMapDialog lang={lang} title={title} onClose={onClose}>
      {author ? <>
        <label className={styles.field}>
          {fields[lang][2]}
          <select value={author.id} onChange={event => setAuthorId(event.target.value)}>
            {authors.map(person => <option key={person.id} value={person.id} dir="auto">{person.name}</option>)}
          </select>
        </label>
        <div className={styles.grid} role="group" aria-label={title}>
          {figures.map(figure => (
            <button className={styles.choice} type="button" key={figure} aria-pressed={chosen === figure}
              onClick={() => onChoose(author, figure)}>
              {figure === "none" ? <Icon name="user" size={34} /> : <Figure kind={figure} />}
              {labels[figure]}
            </button>
          ))}
        </div>
        <p className={styles.note}>{explanation}</p>
        <Action lang={lang} text={show} onActivate={() => onApply(author)} />
      </> : <p className={styles.note}>{labels.empty}</p>}
    </StoryMapDialog>
  );
}

type Filters = { section: string; topic: string; author: string; type: string };
type FilterProps = {
  lang: Lang;
  authors: StoryMapAuthor[];
  data: StoryMapData;
  initial: Filters;
  onApply: (filters: Filters) => void;
  onClear: () => void;
  onClose: () => void;
};

export function StoryMapFilterDialog({ lang, authors, data, initial, onApply, onClear, onClose }: FilterProps) {
  const [draft, setDraft] = useState<Filters>(() => ({
    section: initial.section, topic: initial.topic, author: initial.author, type: initial.type,
  }));
  const copy = getStoryMapCopy(lang);
  const labels = mapLabels(lang);
  const [section, topic, author] = fields[lang];
  const counts = useMemo(() => summarizeMapStories(data.groups.flatMap(group => group.entries)), [data.groups]);
  const types = [
    { type: "article", label: copy.textsLabel, count: counts.articleCount },
    { type: "documentary", label: copy.documentariesLabel, count: counts.documentaryCount },
    { type: "gallery", label: copy.galleriesLabel, count: counts.galleryCount },
  ] as const;
  return (
    <StoryMapDialog lang={lang} title={copy.filtersLabel} onClose={onClose}>
      <div className={styles.types}>
        {types.map(({ type, label, count }) => (
          <button key={type} className={styles.type} type="button" aria-pressed={draft.type === type}
            onClick={() => setDraft({ ...draft, type: draft.type === type ? "" : type })}>
            <Icon name={type} size={20} />{label}<b>{count.toLocaleString(lang)}</b>
          </button>
        ))}
      </div>
      <label className={styles.field}>{section}
        <select value={draft.section} onChange={event => setDraft({ ...draft, section: event.target.value })}>
          {data.sections.map(s => <option key={s.key} value={s.key}>{lang === "sr" && !s.key ? "Sve rubrike" : s.label}</option>)}
        </select>
      </label>
      <label className={styles.field}>{topic}
        <select value={draft.topic} onChange={event => setDraft({ ...draft, topic: event.target.value })}>
          {data.topics.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
        </select>
      </label>
      <label className={styles.field}>{author}
        <select value={draft.author} onChange={event => setDraft({ ...draft, author: event.target.value })}>
          <option value="">{labels.allAuthors}</option>
          {authors.map(a => <option key={a.id} value={a.id} dir="auto">{a.name}</option>)}
        </select>
      </label>
      <div className={styles.actions}>
        <Action lang={lang} clear text={labels.clear} onActivate={onClear} />
        <Action lang={lang} text={labels.show} onActivate={() => onApply(draft)} />
      </div>
    </StoryMapDialog>
  );
}
