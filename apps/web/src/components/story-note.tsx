import { articleReadingTime } from "@/lib/article-metadata";
import { getDictionary, withLang, type Lang } from "@/lib/i18n";
import { getStrapiMediaUrl, unwrapStrapiSingle } from "@/lib/strapi";
import styles from "./kolaz.module.css";

// Approved public copy is specific to this story and yields to any CMS component.
const surveillance = {
  sr: ["U tekstu ste anonimni.", "U telefonu novinara možda niste.", "Zato pišemo o tome ko u Srbiji može da čita prepisku novinara i ljudi koji im se javljaju u poverenju.", "Pročitaj analizu"],
  en: ["You’re anonymous in the story.", "On a journalist’s phone, you may not be.", "That’s why we look at who in Serbia can read messages between journalists and those who contact them in confidence.", "Read the analysis"],
  tr: ["Haberde kimliğiniz gizli.", "Gazetecinin telefonunda ise öyle olmayabilir.", "Bu yüzden Sırbistan’da gazetecilerle kendilerine gizlice ulaşan kişiler arasındaki yazışmaları kimlerin okuyabildiğini araştırıyoruz.", "Analizi oku"],
  fr: ["Dans l’article, vous êtes anonyme.", "Sur le téléphone du journaliste, peut-être pas.", "Nous cherchons donc à savoir qui, en Serbie, peut lire les échanges entre les journalistes et les personnes qui se confient à eux.", "Lire l’analyse"],
  de: ["Im Artikel bleiben Sie anonym.", "Auf dem Handy der Redaktion vielleicht nicht.", "Deshalb fragen wir, wer in Serbien die Nachrichten zwischen Journalisten und ihren vertraulichen Quellen lesen kann.", "Analyse lesen"],
  es: ["En el artículo, tu identidad está protegida.", "En el móvil del periodista, quizá no.", "Por eso investigamos quién puede leer en Serbia los mensajes entre periodistas y quienes les escriben en confianza.", "Leer el análisis"],
  el: ["Στο ρεπορτάζ είστε ανώνυμοι.", "Στο κινητό του δημοσιογράφου ίσως όχι.", "Γι’ αυτό εξετάζουμε ποιος στη Σερβία μπορεί να διαβάσει τα μηνύματα μεταξύ δημοσιογράφων και όσων επικοινωνούν μαζί τους εμπιστευτικά.", "Διαβάστε την ανάλυση"],
  ar: ["هويتك مجهولة في المقال.", "لكنها قد لا تكون كذلك في هاتف الصحفي.", "لذلك نبحث فيمن يستطيع في صربيا قراءة المراسلات بين الصحفيين ومن يتواصلون معهم بسرية.", "اقرأ التحليل"]
} satisfies Record<Lang, string[]>;

type Story = { slug: string; title: string; publishedAt?: string; readingTime?: number; publicationNote?: unknown };
type Illustration = { url?: string; alternativeText?: string; formats?: { medium?: { url?: string }; small?: { url?: string } } };

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function publicCopy(story: Story, lang: Lang) {
  const note = unwrapStrapiSingle<Record<string, unknown>>(story.publicationNote);
  if (!note) {
    if (story.slug !== "ako-nemate-sta-da-krijete-zasto-vas-nadziru") return null;
    const [intro, follow, explanation, link] = surveillance[lang];
    return { lead: [intro, follow].join("\n"), explanation, link, lang, eye: true, image: "", alt: "" };
  }
  if (note.isVisible !== true) return null;

  // Keep a translation together. A partial translation must not mix languages.
  const translated = lang !== "sr" && (text(note[`lead_${lang}`]) || text(note[`explanation_${lang}`]));
  const suffix = translated ? `_${lang}` : "";
  const lead = text(note["lead" + suffix]);
  const explanation = text(note["explanation" + suffix]);
  if (!lead && !explanation) return null;

  const media = unwrapStrapiSingle<Illustration>(note.illustration);
  const url = text(media?.formats?.medium?.url) || text(media?.formats?.small?.url) || text(media?.url);
  const image = /^(?:https?:\/\/|\/(?!\/))/i.test(url) ? getStrapiMediaUrl(url) : "";
  return {
    lead, explanation, link: getDictionary(lang).heroPrimary, lang: translated ? lang : "sr",
    eye: false, image, alt: text(media?.alternativeText),
  };
}

export function storyNote(story: Story, lang: Lang, placement: "home" | "article" = "home") {
  if (!story.publishedAt) return null;
  const note = publicCopy(story, lang);
  if (!note) return null;
  const reading = articleReadingTime(story.readingTime, lang);
  const detail = placement === "article";
  return (
    <div className={detail ? `${styles.frame} ${styles.article}` : styles.frame}>
      <section className={note.eye || note.image ? styles.note : `${styles.note} ${styles.textOnly}`}
        aria-labelledby="note-title" data-story-note={story.slug}>
        {note.eye && <span className={styles.eye} aria-hidden="true"><span className={styles.sprite} /><i /></span>}
        {note.image && <img className={styles.illustration} src={note.image} alt={note.alt} loading="lazy" decoding="async" />}
        <div className={styles.copy}>
          <h2 id="note-title" className={styles.label}>{getDictionary(lang).editorialStatementEyebrow}</h2>
          {note.lead && <p lang={note.lang} dir="auto" className={styles.standfirst}>{note.lead}</p>}
          {note.explanation && <p lang={note.lang} dir="auto" className={styles.explain}>{note.explanation}</p>}
          {!detail && <div className={styles.read}>
            <a href={withLang(`/a/${story.slug}`, lang)} aria-label={`${note.link} · ${story.title.trim()}`}>{note.link}</a>
            {reading && <span>{reading}</span>}
          </div>}
        </div>
      </section>
    </div>
  );
}
