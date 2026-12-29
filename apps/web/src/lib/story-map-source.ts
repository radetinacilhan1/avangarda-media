import { localizeArticle } from "@/lib/content";
import type { PublishedArticle } from "@/lib/editorial";
import type { Lang } from "@/lib/i18n";
import { normalizeSectionRecord } from "@/lib/sections";
import { strapiGet, unwrapStrapiCollection } from "@/lib/strapi";

type MapResponse = { data?: unknown; meta?: { pagination?: { pageCount?: number } } };
export type StoryMapArticle = PublishedArticle & { previewVideo?: Partial<Record<Lang, string | null>> };

/** Shared projection for the two published collections with place relations. */
export async function fetchMapCollection<T>(resource: "articles" | "galleries", lang: Lang) {
  const params = new URLSearchParams();
  const localized = (fields: string[]) => lang === "sr" ? fields : fields.flatMap((field) => [field, `${field}_${lang}`]);
  const select = (prefix: string, fields: string[]) => fields.forEach((field, index) => params.set(`${prefix}[${index}]`, field));
  const mediaFields = ["url", "formats", "alternativeText"];
  if (resource === "articles") {
    select("fields", ["slug", "section", "publishedAt", "editorialDate", "videoEmbedUrl", ...localized(["title", "subtitle"])]);
    select("populate[cover][fields]", mediaFields);
    select("populate[coverMeta][fields]", ["rotation", ...localized(["altText"])]);
  } else {
    select("fields", ["slug", "galleryDate", "publishedAt", "photographerName", "shareImageRotation", ...localized(["title", "description"])]);
    select("populate[shareImage][fields]", mediaFields);
  }
  // The CMS adds mapFigure when supported. Older deployments still serve this selection.
  select("populate[authors][fields]", ["name", "slug", "mapColor", "mapEffect"]);
  select("populate[authors][populate][photo][fields]", ["url", "formats"]);
  select("populate[topics][fields]", ["slug", ...localized(["name"])]);
  select("populate[locations][fields]", ["slug", "country", "region", "latitude", "longitude", "active", ...localized(["name"])]);
  params.set("filters[publishedAt][$notNull]", "true");
  params.set("sort[0]", "publishedAt:desc");
  params.set("sort[1]", "id:asc");
  params.set("pagination[pageSize]", "100");
  const records: T[] = [];
  for (let page = 1; ; page += 1) {
    params.set("pagination[page]", String(page));
    const response = await strapiGet<MapResponse>(`/api/${resource}?${params}`);
    const current = unwrapStrapiCollection<T>(response);
    records.push(...current);
    // Existing publicFind returns a complete collection with meta: {}; standard REST paginates.
    const pages = response?.meta?.pagination?.pageCount;
    if (!current.length || !response?.meta?.pagination || (pages == null ? current.length < 100 : page >= pages)) break;
  }
  return records;
}

export async function fetchStoryMapArticles(lang: Lang): Promise<StoryMapArticle[]> {
  const records = await fetchMapCollection<StoryMapArticle>("articles", lang);
  return records.map((record) => normalizeSectionRecord(localizeArticle(record, lang)))
    .filter((record) => Boolean(record.slug && record.title && record.publishedAt));
}
