import { articleReadingTime } from "@/lib/article-metadata";
import { getDictionary, withLang, type Lang } from "@/lib/i18n";
import styles from "./kolaz.module.css";

// Approved public copy is specific to this story. Strapi's editorNote is internal.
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

type Story = { slug: string; title: string; publishedAt?: string; readingTime?: number };

export function storyNote(story: Story, lang: Lang) {
  if (!story.publishedAt || story.slug !== "ako-nemate-sta-da-krijete-zasto-vas-nadziru") return null;
  const [intro, follow, explanation, link] = surveillance[lang];
  const reading = articleReadingTime(story.readingTime, lang);
  return (
    <div className={styles.frame}>
      <section className={styles.note} aria-labelledby="note-title" data-story-note={story.slug}>
        <span className={styles.eye} aria-hidden="true"><span className={styles.sprite} /><i /></span>
        <div className={styles.copy}>
          <h2 id="note-title" className={styles.label}>{getDictionary(lang).editorialStatementEyebrow}</h2>
          <p className={styles.standfirst}>{intro} <span>{follow}</span></p>
          <p className={styles.explain}>{explanation}</p>
          <div className={styles.read}>
            <a href={withLang(`/a/${story.slug}`, lang)} aria-label={`${link} · ${story.title.trim()}`}>{link}</a>
            {reading && <span>{reading}</span>}
          </div>
        </div>
      </section>
    </div>
  );
}
