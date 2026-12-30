import { withLang, type Lang } from "@/lib/i18n";
import type { SignalItem } from "@/lib/signals";
import { figureValue } from "@/lib/homepage-figures";
import { formatDisplayDate } from "@/lib/strapi";
import { HomepageFigures } from "./homepage-figures";

type SignalBlockProps = {
  lang: Lang;
  title: string;
  signals: SignalItem[];
  variant?: "homepage" | "section" | "article";
  currentAnalysisSlug?: string;
};

export function SignalBlock({
  lang,
  title,
  signals,
  variant = "section",
  currentAnalysisSlug
}: SignalBlockProps) {
  if (!signals.length) {
    return null;
  }

  const counts = new Map<string, number>();
  for (const signal of signals) {
    const label = signal.topicLabel?.trim();
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const occurrence = new Map<string, number>();
  const items = signals.map(signal => {
    const label = signal.topicLabel?.trim();
    let topic = label || signal.title;
    if (label && (counts.get(label) ?? 0) > 1) {
      const index = (occurrence.get(label) ?? 0) + 1;
      occurrence.set(label, index);
      topic = variant === "homepage" ? signal.title : label + " · " + index.toLocaleString(lang);
    }
    const article = signal.relatedAnalysis;
    return {
      id: signal.id, topic, title: signal.title,
      aiData: signal.aiData,
      period: signal.numberDisplay?.period,
      region: signal.region,
      year: signal.date?.match(/^\d{4}/)?.[0],
      date: formatDisplayDate(signal.date, lang),
      description: signal.description,
      source: signal.source,
      sourceUrl: /^https?:\/\//i.test(signal.sourceUrl ?? "") ? signal.sourceUrl : undefined,
      href: article?.publishedAt && article.slug && article.slug !== currentAnalysisSlug
        ? withLang(`/a/${article.slug}`, lang) : undefined,
      method: variant === "article" ? signal.methodNote : undefined,
      note: variant === "article" ? signal.editorialNote : undefined,
      value: figureValue(signal, lang)
    };
  });
  return <HomepageFigures items={items} title={title} lang={lang} variant={variant} />;
}

