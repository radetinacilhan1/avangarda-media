import { articleDisplayDate, getAuthorLabel, localizeArticle } from "@/lib/content";
import { homepageCoverFields, type PublishedArticle } from "@/lib/editorial";
import { formatGalleryImageCount, getGalleryHref, normalizeGalleryCollection } from "@/lib/galleries";
import { stripIndexes } from "@/lib/gallery-reader";
import { coverText } from "@/lib/homepage-rail";
import { getSectionLabel, type Lang, withLang } from "@/lib/i18n";
import { coverPlacement } from "@/lib/photo-orientation";
import { readerPageCopy } from "@/lib/reader-page-copy";
import { formatDisplayDate, getStrapiMediaUrl, strapiGet, unwrapStrapiCollection } from "@/lib/strapi";
import { getYouTubeWatchUrl } from "@/lib/video";
import { FirstRow, type FrontStory } from "./front-stories";
import { SectionTitle } from "./section-title";

type Row = PublishedArticle & {
  relatedGalleries?: unknown;
  previewVideo?: Partial<Record<Lang, string | null>>;
};
type Page = { data: Row[]; meta?: { pagination?: { pageCount?: number } } };

function strip(value: unknown, lang: Lang) {
  const album = normalizeGalleryCollection(value, lang).find(g => g.publishedAt && g.images.length);
  if (!album) return;
  // Keep the actual CMS index even when the same upload appears more than once.
  const frames = stripIndexes(album.images).map(index => {
    const image = album.images[index];
    return {
      number: index + 1, alt: image.alt, src: image.thumbnailUrl || image.src,
      photo: { rotation: image.rotation, width: image.width, height: image.height },
    };
  });
  return {
    frames, title: album.title, href: withLang(getGalleryHref(album.slug), lang),
    count: album.images.length, label: formatGalleryImageCount(album.images.length, lang),
  };
}

async function frontStories(lang: Lang) {
  const translation = (field: string) => lang === "sr" ? [field] : [field, field + "_" + lang];
  const fields = ["section", "slug", "editorialDate", "publishedAt", "videoEmbedUrl",
    ...translation("title"), ...translation("subtitle")];
  const album = "populate[relatedGalleries]";
  const photos = album + "[populate][images]";
  const query = [
    "filters[section][$eq]=front", "filters[publishedAt][$notNull]=true",
    "pagination[pageSize]=12", "sort[0]=publishedAt:desc", "sort[1]=id:desc",
    ...fields.map((key, i) => `fields[${i}]=${key}`),
    ...homepageCoverFields(lang),
    "populate[authors][fields][0]=name",
    ...["active", ...translation("name")].map((key, i) => `populate[locations][fields][${i}]=${key}`),
    album + "[filters][publishedAt][$notNull]=true",
    ...["slug", "publishedAt", ...translation("title")].map((key, i) => `${album}[fields][${i}]=${key}`),
    ...["rotation", ...translation("altText")].map((key, i) => `${photos}[fields][${i}]=${key}`),
    ...["url", "width", "height", "alternativeText", "formats"].map((key, i) =>
      `${photos}[populate][image][fields][${i}]=${key}`),
  ].join("&");
  const stories = new Map<number, FrontStory>();
  for (let page = 1; ; page++) {
    const response = await strapiGet<Page>("/api/articles?" + query + "&pagination[page]=" + page);
    if (!response?.data) throw new Error("Front archive unavailable");
    const before = stories.size;
    for (const record of unwrapStrapiCollection<Row>(response)) {
      const row = localizeArticle(record, lang);
      if (row.section !== "front" || !row.publishedAt || !row.slug || !row.title) continue;
      const locations = unwrapStrapiCollection<{ active?: boolean; name?: string } & Partial<Record<`name_${Lang}`, string>>>(row.locations);
      stories.set(row.id, {
        id: row.id, title: row.title, intro: row.subtitle, href: withLang("/a/" + row.slug, lang),
        date: formatDisplayDate(articleDisplayDate(row), lang), author: getAuthorLabel(row.authors),
        place: locations.filter(l => l.active !== false).map(l => l[`name_${lang}`] || l.name).filter(Boolean).join(", "),
        cover: getStrapiMediaUrl(row.cover?.formats?.large?.url || row.cover?.url),
        alt: coverText(row, lang).alt || row.title, photo: coverPlacement(row),
        video: getYouTubeWatchUrl(row.previewVideo?.[lang] ?? row.videoEmbedUrl),
        album: strip(row.relatedGalleries, lang),
      });
    }
    if (page >= (response.meta?.pagination?.pageCount ?? 1) || stories.size === before) break;
  }
  return [...stories.values()];
}

export async function FrontFirstRow({ lang }: { lang: Lang }) {
  const stories = await frontStories(lang);
  const title = <SectionTitle title={getSectionLabel("front", lang)} />;
  return (
    <FirstRow lang={lang} stories={stories} title={title}>
      {!stories.length && <>
        <p>{readerPageCopy[lang].empty}</p>
        <a href={withLang("/archive", lang)}>{readerPageCopy[lang].archive}</a>
      </>}
    </FirstRow>
  );
}
