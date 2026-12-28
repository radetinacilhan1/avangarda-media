import { canonicalAuthorSlug } from "@/lib/author-aliases";
import type { Lang } from "@/lib/i18n";
import { buildLocalizedUrl, buildPageTitle, getSeoDescription, SITE_URL } from "@/lib/seo";

type ArticleSummary = {
  title: string;
  subtitle?: string;
  focus?: string;
  seo?: Record<string, unknown> | null;
};

export function articleSeo(article: ArticleSummary, lang: Lang) {
  const field = (key: string) => {
    const value = article.seo?.[lang === "sr" ? key : `${key}_${lang}`];
    return typeof value === "string" ? value.trim() : "";
  };
  return {
    title: field("seoTitle") || buildPageTitle(article.title),
    description: field("seoDescription") || article.subtitle?.trim() || article.focus?.trim() || getSeoDescription(lang),
  };
}

export function articleJsonLd({
  article, authors, lang, image, section, slug,
}: {
  article: ArticleSummary & { publishedAt: string; editorialUpdatedAt?: string };
  authors: { name: string; slug?: string }[];
  lang: Lang;
  image?: string;
  section: string;
  slug: string;
}) {
  const url = buildLocalizedUrl(`/a/${slug}`, lang);
  const publisher = { "@id": `${SITE_URL}/#organization` };
  const byline = authors.filter(author => author.name?.trim()).map(author => ({
    "@type": "Person",
    name: author.name.trim(),
    ...(author.slug?.trim() ? { url: buildLocalizedUrl(`/author/${canonicalAuthorSlug(author.slug.trim())}`, lang) } : {}),
  }));
  // Legacy updatedAt also recorded visits. Only use an editorial timestamp.
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: article.title.trim(),
    description: articleSeo(article, lang).description,
    datePublished: article.publishedAt,
    dateModified: article.editorialUpdatedAt && Date.parse(article.editorialUpdatedAt) > Date.parse(article.publishedAt)
      ? article.editorialUpdatedAt : undefined,
    articleSection: section,
    inLanguage: lang,
    image: image && /^https?:\/\//i.test(image) ? [image] : undefined,
    author: byline.length ? byline : publisher,
    publisher,
    isPartOf: { "@id": `${SITE_URL}/#website` },
  }).replace(/</g, "\\u003c");
}
