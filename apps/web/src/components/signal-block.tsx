import { withLang, type Lang } from "@/lib/i18n";
import type { SignalItem } from "@/lib/signals";
import { figureValue } from "@/lib/homepage-figures";
import { formatDisplayDate } from "@/lib/strapi";
import { HomepageFigures } from "./homepage-figures";

import { SignalCard } from "@/components/signal-card";
import styles from "./signal-card.module.css";

type SignalBlockProps = {
  lang: Lang;
  label: string;
  title: string;
  intro?: string;
  signals: SignalItem[];
  ctaLabel: string;
  variant?: "homepage" | "section" | "article";
  currentAnalysisSlug?: string;
};

export function SignalBlock({
  lang,
  label,
  title,
  intro,
  signals,
  ctaLabel,
  variant = "section",
  currentAnalysisSlug
}: SignalBlockProps) {
  if (!signals.length) {
    return null;
  }

  if (variant === "homepage") {
    const items = signals.map(signal => {
      const label = signal.topicLabel?.trim();
      const topic = label && signals.filter(s => s.topicLabel?.trim() === label).length === 1 ? label : signal.title;
      const article = signal.relatedAnalysis;
      return {
        id: signal.id,
        topic,
        title: signal.title,
        aiData: signal.aiData,
        period: signal.numberDisplay?.period,
        region: signal.region,
        year: signal.date?.match(/^\d{4}/)?.[0],
        date: formatDisplayDate(signal.date, lang),
        description: signal.description,
        source: signal.source,
        sourceUrl: /^https?:\/\//i.test(signal.sourceUrl ?? "") ? signal.sourceUrl : undefined,
        href: article?.publishedAt && article.slug ? withLang(`/a/${article.slug}`, lang) : undefined,
        value: figureValue(signal, lang)
      };
    });
    return <HomepageFigures items={items} title={title} lang={lang} />;
  }

  return (
    <section className={`section-block signal-block ${styles.block} signal-block--${variant}`}>
      <div className="section-header signal-block__header">
        <div>
          <span className="eyebrow">{label}</span>
          <h2 className="section-title">{title}</h2>
        </div>
        {intro ? <p className="section-kicker signal-block__intro">{intro}</p> : null}
      </div>

      <div className={`signal-grid ${styles.grid} signal-grid--${variant}`}>
        {signals.map((signal) => (
          <SignalCard
            key={signal.id}
            signal={signal}
            lang={lang}
            ctaLabel={ctaLabel}
            currentAnalysisSlug={currentAnalysisSlug}
            variant={variant}
          />
        ))}
      </div>
    </section>
  );
}

