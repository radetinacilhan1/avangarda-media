import { cache } from "react";
import { localizeArticle, localizeEditorialSignal } from "@/lib/content";
import { compareEditorialArticles, fetchPublishedArticlesWithSource, getEditorialBadges, type PublishedArticle } from "@/lib/editorial";
import { fallbackArticles, fallbackEditorialSignal } from "@/lib/fallback-content";
import { getSectionLabel, withLang, type Lang } from "@/lib/i18n";
import { coverPlacement } from "@/lib/photo-orientation";
import { isDemoContentEnabled } from "@/lib/runtime-content";
import { getStrapiMediaUrl, strapiGet, unwrapStrapiSingle } from "@/lib/strapi";

type EditorialSignalRecord = {
  aiData?: unknown;
  emphasis?: unknown;
  label?: string;
  label_en?: string;
  label_tr?: string;
  label_fr?: string;
  label_de?: string;
  text?: string;
  text_en?: string;
  text_tr?: string;
  text_fr?: string;
  text_de?: string;
  author?: string;
  author_en?: string;
  author_tr?: string;
  author_fr?: string;
  author_de?: string;
  type?: "quote" | "statement" | "question" | "manifesto";
  source?: string;
  source_en?: string;
  source_tr?: string;
  source_fr?: string;
  source_de?: string;
  ctaLabel?: string;
  ctaLabel_en?: string;
  ctaLabel_tr?: string;
  ctaLabel_fr?: string;
  ctaLabel_de?: string;
  isActive?: boolean;
  priority?: number;
  backgroundMode?: "yellow" | "dark" | "outline";
  updatedNote?: string;
  linkedArticle?: unknown;
};

function buildSignalItems(articles: PublishedArticle[], lang: Lang) {
  return [...articles]
    .sort(compareEditorialArticles)
    .slice(0, 6)
    .map((article) => {
      const badges = getEditorialBadges(article, lang);
      const primaryBadge = badges[0];
      const fallbackSignal = article.focus?.trim() || article.subtitle?.trim() || article.title;
      const thumbnail = article.cover?.formats?.thumbnail?.url || article.cover?.formats?.small?.url;

      return {
        id: article.id,
        href: withLang(`/a/${article.slug}`, lang),
        imageUrl: thumbnail ? getStrapiMediaUrl(thumbnail) : undefined,
        photo: coverPlacement(article),
        label: primaryBadge?.label || getSectionLabel(article.section ?? "", lang),
        text: (article.signalText?.trim() || fallbackSignal).trim(),
        tone: primaryBadge?.key ?? null
      };
    })
    .filter((item) => item.text);
}

// Optional editorial feeds can fail independently. Never swallow a Next.js
// redirect or rendering signal, or replace public news with demonstration data.
function unavailable(error: unknown) {
  if (error && typeof error === "object" && "digest" in error) throw error;
  console.warn("[header] Editorial feed temporarily unavailable", error instanceof Error ? error.message : "");
  return null;
}

// Inner pages only need the quotation, never the homepage's article feed.
export const getHeaderSignal = cache(async (lang: Lang) => {
  const signal = await strapiGet<{ data: unknown }>("/api/editorial-signal").catch(unavailable);
  const cmsSignal = unwrapStrapiSingle<EditorialSignalRecord>(signal);
  const rawEditorialSignal = cmsSignal ?? (isDemoContentEnabled() ? fallbackEditorialSignal as EditorialSignalRecord : null);
  const localized = rawEditorialSignal ? localizeEditorialSignal(rawEditorialSignal, lang) : null;
  const activeEditorialSignal = localized && localized.isActive !== false && localized.text.trim() ? localized : null;

  return {
    rawEditorialSignal, activeEditorialSignal,
    quote: cmsSignal ? activeEditorialSignal?.text : undefined,
  };
});

// The homepage and its ticker share the same render and tagged cache.
export const getHeaderContent = cache(async (lang: Lang) => {
  const [published, signal] = await Promise.all([
    fetchPublishedArticlesWithSource(lang, 12, "homepage").catch(unavailable),
    getHeaderSignal(lang),
  ]);
  const hasCmsLatestItems = published?.source === "cms" && published.articles.length > 0;
  const latestItems = hasCmsLatestItems ? published.articles
    : isDemoContentEnabled() ? fallbackArticles.map(item => localizeArticle(item, lang)) : [];

  return {
    ...signal, latestItems, hasCmsLatestItems,
    ticker: buildSignalItems(latestItems, lang),
  };
});
