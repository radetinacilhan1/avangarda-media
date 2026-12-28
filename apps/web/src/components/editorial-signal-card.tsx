import { withLang, type Lang } from "@/lib/i18n";
import { AiDisclosure, MarkedText } from "@/components/editorial-details";
import styles from "./editorial-pages.module.css";

type EditorialSignalType = "quote" | "statement" | "question" | "manifesto";
type EditorialSignalBackground = "yellow" | "dark" | "outline";

export type EditorialSignalCardData = {
  label: string;
  aiData?: unknown;
  emphasis?: unknown;
  text: string;
  author?: string;
  source?: string;
  type: EditorialSignalType;
  ctaLabel?: string;
  href?: string;
  backgroundMode?: EditorialSignalBackground;
};

type EditorialSignalCardProps = {
  signal: EditorialSignalCardData;
  lang: Lang;
};

function getDefaultLabel(type: EditorialSignalType, lang: Lang) {
  if (type === "question") {
    return lang === "en"
      ? "Question of the day"
      : lang === "es"
        ? "Pregunta del día"
        : lang === "el"
          ? "Ερώτηση της ημέρας"
          : lang === "ar"
            ? "سؤال اليوم"
      : lang === "tr"
        ? "Gun'un sorusu"
        : lang === "fr"
          ? "Question du jour"
          : lang === "de"
            ? "Frage des Tages"
            : "Pitanje dana";
  }

  if (type === "quote") {
    return lang === "en"
      ? "Editorial quote"
      : lang === "es"
        ? "Cita editorial"
        : lang === "el"
          ? "Δημοσιογραφικό απόσπασμα"
          : lang === "ar"
            ? "اقتباس تحريري"
      : lang === "tr"
        ? "Editor alintisi"
        : lang === "fr"
          ? "Citation editoriale"
          : lang === "de"
            ? "Redaktionelles Zitat"
            : "Urednički citat";
  }

  if (type === "manifesto") {
    return lang === "en"
      ? "Manifest"
      : lang === "es"
        ? "Manifiesto"
        : lang === "el"
          ? "Μανιφέστο"
          : lang === "ar"
            ? "بيان"
      : lang === "tr"
        ? "Manifesto"
        : lang === "fr"
          ? "Manifeste"
          : lang === "de"
            ? "Manifest"
            : "Manifest";
  }

  return lang === "en"
    ? "Editorial signal"
    : lang === "es"
      ? "Señal editorial"
      : lang === "el"
        ? "Συντακτικό σήμα"
        : lang === "ar"
          ? "إشارة تحريرية"
    : lang === "tr"
      ? "Editor sinyali"
      : lang === "fr"
        ? "Signal editorial"
        : lang === "de"
          ? "Redaktionelles Signal"
          : "Urednički signal";
}

function getDefaultCta(lang: Lang) {
  return lang === "en"
    ? "Read context"
    : lang === "es"
      ? "Leer contexto"
      : lang === "el"
        ? "Διάβασε το πλαίσιο"
        : lang === "ar"
          ? "اقرأ السياق"
    : lang === "tr"
      ? "Baglami oku"
      : lang === "fr"
        ? "Lire le contexte"
        : lang === "de"
          ? "Kontext lesen"
          : "Pročitaj kontekst";
}

export function EditorialSignalCard({ signal, lang }: EditorialSignalCardProps) {
  const label = signal.label?.trim() || getDefaultLabel(signal.type, lang);
  const href = signal.href ? withLang(signal.href, lang) : "";
  const source = signal.source?.trim();
  const quoted = signal.type === "quote" && !/^[„“«"»]/u.test(signal.text.trim());
  const quotes = lang==="sr" || lang==="de" ? ["„","“"] : ["fr","es","ar","el"].includes(lang) ? ["«","»"] : ["“","”"];
  return (
    <section className={styles.statement} data-kind={signal.type}>
      <header>
        <span>{label}</span>
        {signal.author && <bdi>{signal.author}</bdi>}
        {source && source !== signal.author && (/^https?:\/\//i.test(source)
          ? <a href={source} target="_blank" rel="noopener noreferrer">{source}</a> : <bdi>{source}</bdi>)}
        <AiDisclosure value={signal.aiData} lang={lang} />
      </header>
      <blockquote>
        {quoted && quotes[0]}<MarkedText text={signal.text} lang={lang} marks={signal.emphasis} />{quoted && quotes[1]}
      </blockquote>
      {href && <a href={href}>{signal.ctaLabel?.trim() || getDefaultCta(lang)} <span aria-hidden="true">{lang==="ar"?"↖":"↗"}</span></a>}
    </section>
  );
}
