import { getFactCheckCopy, type FactCheckRating } from "@/lib/fact-check-copy";
import type { FactCheck } from "@/lib/fact-checks";
import { withLang, type Lang } from "@/lib/i18n";
import { formatDisplayDate } from "@/lib/strapi";
import styles from "./fact-check-desk.module.css";

const signs: Record<FactCheckRating, string> = {
  true: "✓", partly_true: "◐", false: "×", misleading: "≠", unverifiable: "?",
};

export function RatingSign({ rating }: { rating: FactCheckRating }) {
  return <span aria-hidden="true" className={styles.sign}>{signs[rating]}</span>;
}

export function DocumentIcon({ size }: { size: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="M4 3h16v18H4zM8 8h8M8 12h8M8 16h5" />
  </svg>;
}

export function FactCheckList({ checks, available, lang }: { checks: FactCheck[]; available: boolean; lang: Lang }) {
  const copy = getFactCheckCopy(lang);
  return <div data-fact-list={!available ? "unavailable" : checks.length ? "published" : "empty"}>
    {(!available || !checks.length) && <p role="status" className={styles.notice}>
      <DocumentIcon size={25} />{available ? copy.empty : copy.unavailable}
    </p>}
    {checks.length > 0 && <section aria-labelledby="fact-published">
      <h2 id="fact-published" className={styles.label}>{copy.back}</h2>
      {checks.map(check => {
        const href = withLang(`/provera-cinjenica/${check.slug}`, lang);
        return <article key={check.id} className={styles.check} data-rating={check.rating}>
          <div className={styles.verdict}>
            <RatingSign rating={check.rating} />
            <strong>{copy.ratings[check.rating]}</strong>
            <time dateTime={check.checkedAt} title={copy.checked}>{formatDisplayDate(check.checkedAt, lang)}</time>
          </div>
          <div lang={check.canonicalLang} dir={check.canonicalLang === "ar" ? "rtl" : "ltr"}>
            <h3><a href={href}>{check.title}</a></h3>
            <p>{check.summary}</p>
          </div>
          <a className={styles.link} href={href} aria-label={copy.open + " – " + check.title}>
            {copy.open}<span aria-hidden="true">→</span>
          </a>
        </article>;
      })}
    </section>}
  </div>;
}
