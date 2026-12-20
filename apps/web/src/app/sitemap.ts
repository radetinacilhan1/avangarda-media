import { getArticleLanguages, getTitleLanguages, translatedTitleFields } from "@/lib/article-languages";
import type { MetadataRoute } from "next";
import { canonicalAuthorSlug } from "@/lib/author-aliases";
import { fetchFactChecks } from "@/lib/fact-checks";

import { languages, type Lang } from "@/lib/i18n";
import { buildLocalizedUrl, languageAlternates } from "@/lib/seo";
import { strapiGet, unwrapStrapiCollection } from "@/lib/strapi";

export const revalidate = 300;
export const dynamic = "force-static";

const baseRoutes = [
  "/",
  "/section/front",
  "/section/analysis",
  "/section/interview",
  "/section/column",
  "/archive",
  "/galerije",
  "/mapa",
  "/ljudska-prava",
  "/provera-cinjenica",
  "/pravni-kompas",
  "/interaktivno",
  "/interaktivno/moc",
  "/interaktivno/rogozna",
  "/interaktivno/cekaonica",
  "/interaktivno/algoritam",
  "/interaktivno/neutralni-covek",
  "/dokumentarci",
  "/o-nama",
  "/contact",
  "/help",
  "/contribute",
  "/podrzi",
  "/privacy-policy",
  "/cookie-policy",
  "/terms-of-use",
  "/editorial-principle",
  "/impresum",
  "/topics",
  "/sistem",
  "/teren",
  "/tisina",
  "/kontra"
] as const;

type Row = {
  id: number | string;
  slug?: string;
  title?: string;
  bio?: string;
  publishedAt?: string;
  updatedAt?: string;
  authors?: unknown;
  topics?: unknown;
  isActive?: boolean;
  portfolioEnabled?: boolean;
};
type Response = { data?: unknown; meta?: { pagination?: { total?: number } } };

const allLanguages = languages.map(({ code }) => code);
const publishedFields = ["slug", "publishedAt", "title", ...translatedTitleFields];
const articleFields = [...publishedFields, ...allLanguages.map(lang => lang === "sr" ? "content" : `content_${lang}`)];

// Custom Strapi controllers understand flat start/limit. Some return no total,
// so advance by the actual batch size and request a final empty batch.
async function collect(path: string, fields: string[], limit = 100) {
  const selection = fields.map((field, index) => `fields[${index}]=${field}`).join("&");
  const records: Row[] = [];
  const seen = new Set<string>();
  for (;;) {
    const response = await strapiGet<Response>(`${path}&${selection}&sort=id:asc&start=${records.length}&limit=${limit}`);
    if (!response || !Array.isArray(response.data)) {
      if (!process.env.STRAPI_URL && !process.env.NEXT_PUBLIC_STRAPI_URL) return [];
      throw new Error("Incomplete sitemap source");
    }
    const batch = unwrapStrapiCollection<Row>(response);
    const total = response.meta?.pagination?.total;
    if (!batch.length) {
      if (total != null && total !== records.length) throw new Error("Incomplete sitemap page");
      break;
    }
    for (const row of batch) {
      const id = String(row.id ?? row.slug ?? "");
      if (!id || seen.has(id)) throw new Error("Repeated sitemap page");
      seen.add(id);
      records.push(row);
    }
    if (total != null && records.length > total) throw new Error("Inconsistent sitemap total");
    if (records.length === total) break;
  }
  return records;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const live = "filters[publishedAt][$notNull]=true";
  const details = (resource: string) => collect(`/api/${resource}?${live}`, [...publishedFields, "updatedAt"]);
  const [articles, authors, members, rights, resources, galleries, facts] = await Promise.all([
    // Check stored translations in small batches rather than caching all eight bodies for the entire archive.
    collect(`/api/articles?${live}&populate[authors][fields][0]=slug&populate[topics][fields][0]=slug`, articleFields, 5),
    collect("/api/authors?filters[bio][$notNull]=true", ["slug", "bio"]),
    collect("/api/team-members?filters[isActive][$eq]=true&filters[portfolioEnabled][$eq]=true",
      ["slug", "isActive", "portfolioEnabled", "updatedAt"]),
    details("human-rights"),
    details("legal-resources"),
    details("galleries"),
    fetchFactChecks("sr"),
  ]);
  if (!facts.available && (process.env.STRAPI_URL || process.env.NEXT_PUBLIC_STRAPI_URL)) {
    throw new Error("Incomplete fact-check sitemap source");
  }

  const sitemap: MetadataRoute.Sitemap = [];
  const paths = new Set<string>();
  function add(pathname: string, codes: Lang[] = allLanguages, modified?: string) {
    if (paths.has(pathname)) return;
    paths.add(pathname);
    const alternates = { languages: languageAlternates(pathname, codes) };
    for (const code of codes) {
      sitemap.push({
        url: buildLocalizedUrl(pathname, code),
        ...(modified && Number.isFinite(Date.parse(modified)) ? { lastModified: new Date(modified) } : {}),
        alternates,
      });
    }
  }

  for (const pathname of baseRoutes) add(pathname);
  for (const article of articles) {
    if (!article.publishedAt || !article.slug?.trim() || !article.title?.trim()) continue;
    // Tracking views changes article.updatedAt. It is not an editorial revision.
    add(`/a/${encodeURIComponent(article.slug.trim())}`, getArticleLanguages(article));
    for (const author of unwrapStrapiCollection<Row>(article.authors)) {
      if (author.slug?.trim()) add(`/author/${encodeURIComponent(canonicalAuthorSlug(author.slug.trim()))}`);
    }
    for (const topic of unwrapStrapiCollection<Row>(article.topics)) {
      if (topic.slug?.trim()) add(`/topic/${encodeURIComponent(topic.slug.trim())}`);
    }
  }
  for (const author of authors) {
    if (author.bio?.trim() && author.slug?.trim()) {
      add(`/author/${encodeURIComponent(canonicalAuthorSlug(author.slug.trim()))}`);
    }
  }
  for (const member of members) {
    if (member.isActive && member.portfolioEnabled && member.slug?.trim()) {
      add(`/people/${encodeURIComponent(member.slug.trim())}`, allLanguages, member.updatedAt);
    }
  }
  for (const [prefix, records] of [["ljudska-prava", rights], ["pravni-kompas", resources], ["galerije", galleries]] as const) {
    for (const record of records) {
      if (record.publishedAt && record.slug?.trim() && record.title?.trim()) {
        add(`/${prefix}/${encodeURIComponent(record.slug.trim())}`, getTitleLanguages(record), record.updatedAt);
      }
    }
  }
  for (const check of facts.checks) add(`/provera-cinjenica/${check.slug}`, check.availableLanguages, check.updatedAt);
  return sitemap;
}
