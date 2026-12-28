import { articleDisplayDate, getAuthorNames, localizeArticle } from "@/lib/content";
import { fallbackArticles, getFallbackImpactMetrics } from "@/lib/fallback-content";
import type { Lang } from "@/lib/i18n";
import { isDemoContentEnabled } from "@/lib/runtime-content";
import { normalizeSectionRecord, normalizeSectionSlug } from "@/lib/sections";
import { strapiGet, unwrapStrapiCollection, unwrapStrapiSingle } from "@/lib/strapi";

export type EditorialControl = {
  isFeatured: boolean;
  isBreaking: boolean;
  isTrending: boolean;
  priority: number;
};

export type EditorialBadge = {
  key: "featured" | "breaking" | "trending";
  label: string;
};

export const EDITORIAL_DIRECTION_KEYS = ["system", "field", "silence", "counter"] as const;

export type EditorialDirectionKey = (typeof EDITORIAL_DIRECTION_KEYS)[number];

type EditorialDirectionRecord = {
  id?: number;
  slug?: string;
  title?: string;
};

type EditorialRecord = {
  editorialControl?: unknown;
  publishedAt?: string;
};

type NamedEntity = {
  id?: number | string;
  name?: string;
  slug?: string;
};

export type PublishedArticle = {
  id: number;
  title: string;
  subtitle?: string;
  content?: string;
  slug: string;
  section?: string;
  publishedAt?: string;
  editorialDate?: string;
  year?: number;
  focus?: string;
  style?: string;
  signalText?: string;
  readingTime?: number;
  publicationNote?: unknown;
  distributionNote?: string;
  videoEmbedUrl?: string;
  homepageVideo?: Partial<Record<Lang, string | null>>;
  hideHomepageVideo?: boolean;
  viewCount?: number;
  title_en?: string;
  title_tr?: string;
  title_fr?: string;
  title_de?: string;
  subtitle_en?: string;
  subtitle_tr?: string;
  subtitle_fr?: string;
  subtitle_de?: string;
  content_en?: string;
  content_tr?: string;
  content_fr?: string;
  content_de?: string;
  signalText_en?: string;
  signalText_tr?: string;
  signalText_fr?: string;
  signalText_de?: string;
  distributionNote_en?: string;
  distributionNote_tr?: string;
  distributionNote_fr?: string;
  distributionNote_de?: string;
  distributionNote_es?: string;
  distributionNote_el?: string;
  distributionNote_ar?: string;
  authors?: unknown;
  topics?: unknown;
  tags?: unknown;
  locations?: unknown;
  relatedArticles?: unknown;
  editorialDirection?: unknown;
  coverMeta?: unknown;
  imageCredits?: unknown;
  bodyImages?: unknown;
  cover?: {
    url?: string;
    alternativeText?: string;
    caption?: string;
    width?: number;
    height?: number;
    formats?: {
      large?: { url?: string };
      medium?: { url?: string };
      small?: { url?: string };
      thumbnail?: { url?: string };
    };
  };
  editorialControl?: unknown;
};

type PublishedArticleFilters = {
  q?: string;
  section?: string;
  year?: string;
  author?: string;
  topic?: string;
  style?: string;
  location?: string;
  sort?: "newest" | "oldest";
};

export type HomepageImpactMetrics = {
  articlesCount: number | null;
  topicsCount: number | null;
  authorsCount: number | null;
  recentArticlesCount: number | null;
};

export type PublishedArticlesResult = {
  articles: PublishedArticle[];
  source: "cms" | "fallback";
};

type CountResponse = {
  data?: unknown;
  meta?: {
    pagination?: {
      total?: number;
    };
  };
} | null;

const ARTICLE_POPULATE_QUERY = [
  "populate[authors]=*",
  "populate[cover]=*",
  "populate[topics]=*",
  "populate[locations]=*",
  "populate[editorialControl]=*",
  "populate[editorialDirection]=*",
  "populate[coverMeta][populate][0]=image",
  "populate[imageCredits][populate][0]=image",
  "populate[bodyImages][populate][0]=image",
].join("&");

// The article detail cache is shared across languages. Keep all note translations
// in that record and request only the media fields used by the illustration.
export const PUBLICATION_NOTE_POPULATE = ["url", "alternativeText", "formats"]
  .map((field, index) => `populate[publicationNote][populate][illustration][fields][${index}]=${field}`)
  .join("&");

// This feed also supplies the headline cards while the manual selection is
// uninitialized. Avoid fetching full article bodies and all their photos.
export function homepageCoverFields(lang: Lang) {
  const localized = lang === "sr" ? [] : ["altText_" + lang, "caption_" + lang];
  return [
    ...["rotation", "altText", "caption", ...localized].map((field, i) => `populate[coverMeta][fields][${i}]=${field}`),
    ...["url", "formats", "width", "height", "alternativeText", "caption"].map((field, i) => `populate[cover][fields][${i}]=${field}`),
  ];
}

function homepageArticleProjection(lang: Lang) {
  const translatable = ["title", "subtitle", "focus", "signalText"];
  const fields = [
    "slug", "section", "publishedAt", "editorialDate", "readingTime", "style", "videoEmbedUrl",
    ...translatable, ...(lang === "sr" ? [] : translatable.map(field => `${field}_${lang}`)),
  ];
  return [
    ...fields.map((field, index) => `fields[${index}]=${field}`),
    "populate[authors][fields][0]=name", "populate[authors][fields][1]=slug",
    "populate[locations][fields][0]=name", "populate[locations][fields][1]=active",
    ...(lang === "sr" ? [] : [`populate[locations][fields][2]=name_${lang}`]),
    "populate[editorialControl]=*",
    ...homepageCoverFields(lang),
    PUBLICATION_NOTE_POPULATE,
  ].join("&");
}

const editorialDirectionKeyToSlug: Record<EditorialDirectionKey, string> = {
  system: "sistem",
  field: "teren",
  silence: "tisina",
  counter: "kontra"
};

function normalizeValue(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function stripMarkup(value?: string) {
  return (value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getRelationRecords(value: unknown) {
  return unwrapStrapiCollection<NamedEntity>(value)
    .map((item) => ({
      id: item.id,
      name: item.name?.trim() || "",
      slug: item.slug?.trim() || ""
    }))
    .filter((item) => item.name || item.slug);
}

function extractCollectionTotal(response: CountResponse) {
  const total = response?.meta?.pagination?.total;
  if (typeof total === "number" && Number.isFinite(total)) {
    return total;
  }

  // Avangarda's publicFind controllers use entityService.findMany directly:
  // they return the complete filtered collection and meta: {}, ignoring the
  // REST pagination object. Keep supporting that response without treating a
  // missing/failed response (or an incomplete paginated response) as zero.
  if (!response?.meta?.pagination && Array.isArray(response?.data)) {
    return response.data.length;
  }

  return null;
}

export function getArticleYear(article: Pick<PublishedArticle, "publishedAt" | "editorialDate" | "year">) {
  if (typeof article.year === "number" && Number.isFinite(article.year)) {
    return article.year;
  }

  const value = articleDisplayDate(article);
  if (value) {
    const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Number(value.slice(0, 4)) : new Date(value).getFullYear();
    if (Number.isFinite(parsed)) return parsed;
  }

  return null;
}

export async function fetchPublishedArticlesWithSource(
  lang: Lang, pageSize = 160, projection: "full" | "homepage" = "full"
): Promise<PublishedArticlesResult> {
  const query = projection === "homepage" ? homepageArticleProjection(lang) : ARTICLE_POPULATE_QUERY;
  const response = await strapiGet<{ data?: unknown }>(
    `/api/articles?${query}&sort[0]=publishedAt:desc&pagination[pageSize]=${pageSize}&filters[publishedAt][$notNull]=true`
  );
  if ((!response || !Array.isArray(response.data)) && !isDemoContentEnabled()) {
    throw new Error("Published articles are temporarily unavailable");
  }
  const articles = unwrapStrapiCollection<PublishedArticle>(response)
    .map((item) => normalizeSectionRecord(localizeArticle(item, lang)))
    .filter((item) => Boolean(item.slug && item.title));

  if (articles.length) {
    return {
      articles,
      source: "cms"
    };
  }

  return {
    articles: isDemoContentEnabled()
      ? fallbackArticles
          .slice(0, pageSize)
          .map((item) => normalizeSectionRecord(localizeArticle(item as PublishedArticle, lang)))
          .filter((item) => Boolean(item.slug && item.title))
      : [],
    source: "fallback"
  };
}

export async function fetchPublishedArticles(lang: Lang, pageSize = 160): Promise<PublishedArticle[]> {
  const result = await fetchPublishedArticlesWithSource(lang, pageSize);
  return result.articles;
}

export async function fetchHomepageImpactMetrics(): Promise<HomepageImpactMetrics> {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);
  const sevenDayWindowStart = sevenDaysAgo.toISOString();
  const fetchOpts = { next: { revalidate: 60 as const } };

  const [articlesRes, topicsRes, authorsRes, recentArticlesRes] = await Promise.all([
    strapiGet<CountResponse>(
      "/api/articles?filters[publishedAt][$notNull]=true&pagination[page]=1&pagination[pageSize]=1&pagination[withCount]=true",
      fetchOpts
    ),
    strapiGet<CountResponse>(
      "/api/topics?pagination[page]=1&pagination[pageSize]=1&pagination[withCount]=true",
      fetchOpts
    ),
    strapiGet<CountResponse>(
      "/api/authors?pagination[page]=1&pagination[pageSize]=1&pagination[withCount]=true",
      fetchOpts
    ),
    strapiGet<CountResponse>(
      `/api/articles?filters[publishedAt][$gte]=${encodeURIComponent(sevenDayWindowStart)}&pagination[page]=1&pagination[pageSize]=1&pagination[withCount]=true`,
      {
        ...fetchOpts,
        cacheKey: "homepage-impact-metrics:recent-articles:v1"
      }
    )
  ]);

  const metrics = {
    articlesCount: extractCollectionTotal(articlesRes),
    topicsCount: extractCollectionTotal(topicsRes),
    authorsCount: extractCollectionTotal(authorsRes),
    recentArticlesCount: extractCollectionTotal(recentArticlesRes)
  };

  if (Object.values(metrics).some(value => value !== null)) {
    return metrics;
  }

  return isDemoContentEnabled()
    ? getFallbackImpactMetrics()
    : {
        articlesCount: null,
        topicsCount: null,
        authorsCount: null,
        recentArticlesCount: null
      };
}

export function filterPublishedArticles(
  articles: PublishedArticle[],
  {
    q = "",
    section = "",
    year = "",
    author = "",
    topic = "",
    style = "",
    location = "",
    sort = "newest"
  }: PublishedArticleFilters
) {
  const normalizedQuery = normalizeValue(q);
  const normalizedSection = normalizeValue(normalizeSectionSlug(section));
  const normalizedYear = normalizeValue(year);
  const normalizedAuthor = normalizeValue(author);
  const normalizedTopic = normalizeValue(topic);
  const normalizedStyle = normalizeValue(style);
  const normalizedLocation = normalizeValue(location);

  const filtered = articles.filter((article) => {
    const articleAuthors = getAuthorNames(article.authors);
    const articleTopics = getRelationRecords(article.topics);
    const articleLocations = getRelationRecords(article.locations);
    const articleYear = getArticleYear(article);

    if (normalizedSection && normalizeValue(normalizeSectionSlug(article.section || "")) !== normalizedSection) {
      return false;
    }

    if (normalizedYear && normalizeValue(String(articleYear || "")) !== normalizedYear) {
      return false;
    }

    if (normalizedStyle && normalizeValue(article.style || "") !== normalizedStyle) {
      return false;
    }

    if (
      normalizedAuthor &&
      !articleAuthors.some((name) => normalizeValue(name) === normalizedAuthor) &&
      !getRelationRecords(article.authors).some((item) => normalizeValue(item.slug) === normalizedAuthor)
    ) {
      return false;
    }

    if (
      normalizedTopic &&
      !articleTopics.some((item) => normalizeValue(item.name) === normalizedTopic || normalizeValue(item.slug) === normalizedTopic)
    ) {
      return false;
    }

    if (
      normalizedLocation &&
      !articleLocations.some((item) => normalizeValue(item.name) === normalizedLocation || normalizeValue(item.slug) === normalizedLocation)
    ) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = normalizeValue([
      article.title,
      article.subtitle,
      article.focus,
      article.style,
      stripMarkup(article.content),
      ...articleAuthors,
      ...articleTopics.map((item) => item.name),
      ...articleLocations.map((item) => item.name)
    ].filter(Boolean).join(" "));

    return haystack.includes(normalizedQuery);
  });

  return filtered.sort((left, right) => {
    const delta = getPublishedScore(right.publishedAt) - getPublishedScore(left.publishedAt);
    return sort === "oldest" ? -delta : delta;
  });
}

function toBoolean(value: unknown) {
  return value === true;
}

function toNumber(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  return 0;
}

function getBadgeLabels(lang: Lang) {
  return lang === "en"
    ? { featured: "Featured", breaking: "Breaking", trending: "Trending" }
    : lang === "es"
      ? { featured: "Destacado", breaking: "Urgente", trending: "En tendencia" }
      : lang === "el"
        ? { featured: "Προβεβλημένο", breaking: "Έκτακτο", trending: "Τάση" }
    : lang === "tr"
      ? { featured: "One Cikan", breaking: "Son Dakika", trending: "Gundemde" }
      : lang === "ar"
        ? { featured: "مميز", breaking: "عاجل", trending: "رائج" }
      : lang === "fr"
        ? { featured: "A la une", breaking: "Urgent", trending: "Tendance" }
        : lang === "de"
          ? { featured: "Im Fokus", breaking: "Eilmeldung", trending: "Im Trend" }
          : {
              featured: "Istaknuto",
              breaking: "Udarno",
              trending: "U trendu"
            };
}

function getPublishedScore(value?: string) {
  const score = Date.parse(value || "");
  return Number.isFinite(score) ? score : 0;
}

export function getEditorialControl(record?: EditorialRecord | null): EditorialControl {
  const value = unwrapStrapiSingle<Partial<EditorialControl>>(record?.editorialControl);

  return {
    isFeatured: toBoolean(value?.isFeatured),
    isBreaking: toBoolean(value?.isBreaking),
    isTrending: toBoolean(value?.isTrending),
    priority: toNumber(value?.priority)
  };
}

export function getArticleEditorialDirection(record?: Pick<PublishedArticle, "editorialDirection"> | null) {
  const direction = unwrapStrapiSingle<EditorialDirectionRecord>(record?.editorialDirection);
  if (!direction?.slug) {
    return null;
  }

  return {
    id: direction.id,
    slug: direction.slug.trim(),
    title: direction.title?.trim() || ""
  };
}

export function getArticlesByEditorialDirection(
  articles: PublishedArticle[],
  direction: EditorialDirectionKey
) {
  const expectedSlug = editorialDirectionKeyToSlug[direction];
  return articles.filter((article) => getArticleEditorialDirection(article)?.slug === expectedSlug);
}

export function hasEditorialSignal(record?: EditorialRecord | null) {
  const control = getEditorialControl(record);
  return control.isFeatured || control.isBreaking || control.isTrending || control.priority !== 0;
}

export function compareEditorialArticles<T extends EditorialRecord>(left: T, right: T) {
  const a = getEditorialControl(left);
  const b = getEditorialControl(right);

  if (a.isFeatured !== b.isFeatured) return Number(b.isFeatured) - Number(a.isFeatured);
  if (a.priority !== b.priority) return b.priority - a.priority;
  if (a.isBreaking !== b.isBreaking) return Number(b.isBreaking) - Number(a.isBreaking);
  if (a.isTrending !== b.isTrending) return Number(b.isTrending) - Number(a.isTrending);

  return getPublishedScore(right.publishedAt) - getPublishedScore(left.publishedAt);
}

export function getEditorialBadges(record: EditorialRecord | null | undefined, lang: Lang): EditorialBadge[] {
  const control = getEditorialControl(record);
  const labels = getBadgeLabels(lang);
  const badges: EditorialBadge[] = [];

  if (control.isBreaking) {
    badges.push({ key: "breaking", label: labels.breaking });
  }

  if (control.isFeatured) {
    badges.push({ key: "featured", label: labels.featured });
  }

  if (control.isTrending) {
    badges.push({ key: "trending", label: labels.trending });
  }

  return badges;
}
