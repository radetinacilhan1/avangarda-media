import { canonicalAuthorSlug } from "@/lib/author-aliases";
import { articleDisplayDate, localizeArticle, localizeTopic } from "@/lib/content";
import { homepageCoverFields, type PublishedArticle } from "@/lib/editorial";
import { buildAuthors, coverText } from "@/lib/homepage-rail";
import { type Lang, withLang } from "@/lib/i18n";
import { coverPlacement, type PhotoPlacement } from "@/lib/photo-orientation";
import { formatDisplayDate, getStrapiMediaUrl, strapiGet, unwrapStrapiCollection } from "@/lib/strapi";
import { getYouTubeWatchUrl } from "@/lib/video";

export type SectionStory = {
  id: number;
  title: string;
  href: string;
  intro: string;
  date: string;
  image: string;
  thumbnail?: string;
  photo?: PhotoPlacement;
  alt: string;
  videoUrl: string | null;
  topics?: string[];
  authors: { id: string; name: string; portrait: string; href?: string }[];
};

type Section = "column" | "interview" | "analysis";
type Story = PublishedArticle & { previewVideo?: Partial<Record<Lang, string | null>> };
type Byline = { id: number; slug?: string; name: string };
type Page = { data: unknown[]; meta?: { pagination?: { pageCount?: number } } };

async function archive(section: Section, lang: Lang) {
  const fields = ["slug", "section", "publishedAt", "editorialDate", "title", "subtitle",
    ...(section === "interview" ? ["videoEmbedUrl"] : []),
    ...(lang === "sr" ? [] : ["title_" + lang, "subtitle_" + lang])];
  const query = [
    "filters[section][$eq]=" + section, "filters[publishedAt][$notNull]=true",
    "pagination[pageSize]=60", "sort[0]=publishedAt:desc", "sort[1]=id:desc",
    ...fields.map((field, i) => "fields[" + i + "]=" + field),
    ...homepageCoverFields(lang),
    ...(section === "analysis" ? ["populate[topics]=*"] : []),
    "populate[authors][fields][0]=name", "populate[authors][fields][1]=slug",
    "populate[authors][populate][publicProfile][fields][0]=slug",
    "populate[authors][populate][photo][fields][0]=url",
    "populate[authors][populate][photo][fields][1]=formats",
  ].join("&");
  const stories = new Map<number, Story>();
  for (let page = 1; ; page++) {
    const result = await strapiGet<Page>("/api/articles?" + query + "&pagination[page]=" + page);
    if (!Array.isArray(result?.data)) throw new Error("Section archive unavailable");
    const before = stories.size;
    for (const row of unwrapStrapiCollection<Story>(result)) {
      const story = localizeArticle(row, lang);
      if (story.section === section && story.slug && story.title && story.publishedAt) stories.set(row.id, story);
    }
    if (stories.size === before || page >= (result.meta?.pagination?.pageCount ?? 1)) break;
  }
  return [...stories.values()];
}

export async function sectionStories(section: Section, lang: Lang): Promise<SectionStory[]> {
  const [rows, people] = await Promise.all([
    archive(section, lang),
    strapiGet<{ data: unknown[] }>(
      "/api/team-members?filters[isActive][$eq]=true&filters[portfolioEnabled][$eq]=true&fields[0]=slug"
      + "&populate[portrait][fields][0]=url&populate[portrait][fields][1]=formats&populate[portrait][fields][2]=alternativeText"
    ),
  ]);
  const profiles = new Map(buildAuthors([], people?.data, rows, lang).map(author => [author.slug, author]));
  return rows.map(row => {
    const formats = row.cover?.formats;
    const authors = unwrapStrapiCollection<Byline>(row.authors).filter(person => person.name?.trim()).map(person => {
      const slug = person.slug && canonicalAuthorSlug(person.slug);
      const profile = slug ? profiles.get(slug) : undefined;
      return { id: slug || "author-" + person.id, name: profile?.name || person.name.trim(),
        portrait: profile?.portrait?.src || "", href: profile?.profileHref };
    });
    return {
      id: row.id, title: row.title, href: withLang("/a/" + row.slug, lang),
      topics: section === "analysis" ? unwrapStrapiCollection<Record<string, unknown>>(row.topics)
        .map(topic => localizeTopic(topic, lang).name?.trim()).filter(Boolean) : undefined,
      intro: row.subtitle || "", date: formatDisplayDate(articleDisplayDate(row), lang),
      image: getStrapiMediaUrl(formats?.large?.url || formats?.medium?.url || row.cover?.url),
      thumbnail: getStrapiMediaUrl(formats?.small?.url || formats?.medium?.url || row.cover?.url),
      photo: coverPlacement(row), alt: coverText(row, lang).alt || row.title, authors,
      videoUrl: getYouTubeWatchUrl(row.previewVideo?.[lang] ?? row.videoEmbedUrl) || null,
    };
  });
}
