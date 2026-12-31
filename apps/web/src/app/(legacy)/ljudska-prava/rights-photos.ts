import type { Lang } from "@/lib/i18n";
import { getImageCreditDisplay, normalizeImageCredits, resolveImageAlt, resolveImageCaption } from "@/lib/image-credits";
import { strapiGet, unwrapStrapiCollection, unwrapStrapiSingle } from "@/lib/strapi";

// The approved pictures are article covers or uploads in published galleries.
// Identify the latter by media ID, independently of the editor's frame order.
const covers = {
  work: "radili-smo-bolesni-da-bismo-docekali-penziju",
  school: "sangajska-lista-sta-nam-rang-zaista-govori-o-kvalitetu-univerziteta",
  hospital: "cuti-oduvek-je-tako-bilo-kako-je-eksploatacija-mladih-lekara-postala-pravilo",
};
const albums = {
  city: "stolice-zastave-i-jedna-izborna-noc",
  street: "put-pobednika-predaja-studentske-liste-rik-u",
  nature: "priroda-u-nama-rogozna-ilegalna-seca",
};

type Row = { slug: string; cover?: unknown; coverMeta?: unknown; images?: unknown };
type Media = { id: number; url?: string };

function projection(slugs: string[], group: "coverMeta" | "images", lang: Lang) {
  const media = group === "images" ? "populate[images][populate][image]" : "populate[cover]";
  const credit = ["altText", "caption", "rotation", "creditType", "authorName", "sourceName", "sourceUrl",
    "year", "photoDate", "license", "copyrightNotice", "showCredit", "aiData",
    ...(lang === "sr" ? [] : ["altText_" + lang, "caption_" + lang])];
  return [
    "fields[0]=slug", "filters[publishedAt][$notNull]=true",
    ...slugs.map((slug, i) => `filters[slug][$in][${i}]=${encodeURIComponent(slug)}`),
    ...credit.map((key, i) => `populate[${group}][fields][${i}]=${key}`),
    ...["id", "url", "width", "height", "formats", "caption", "alternativeText"].map((key, i) =>
      `${media}[fields][${i}]=${key}`),
  ].join("&");
}

function photoFor(image: unknown, metadata: unknown, lang: Lang) {
  const file = unwrapStrapiSingle<Media>(image);
  if (!file?.url) return;
  const [credit] = normalizeImageCredits([{ ...unwrapStrapiSingle<Record<string, unknown>>(metadata), image: file }], lang);
  if (!credit?.imageUrl) return;
  const display = getImageCreditDisplay(credit, lang);
  return {
    src: credit.imageUrl, alt: resolveImageAlt({ credit }), caption: resolveImageCaption(credit),
    size: { width: credit.mediaWidth, height: credit.mediaHeight, rotation: credit.rotation },
    credit: display?.mainText, fullCredit: display?.plainText, aiData: credit.aiData,
  };
}

export type RightsPhoto = ReturnType<typeof photoFor>;

export async function rightsPhotos(lang: Lang) {
  const [articles, galleries] = await Promise.all([
    strapiGet("/api/articles?" + projection(Object.values(covers), "coverMeta", lang)),
    strapiGet("/api/galleries?" + projection(Object.values(albums), "images", lang)),
  ]);
  const stories = unwrapStrapiCollection<Row>(articles);
  const sets = unwrapStrapiCollection<Row>(galleries);
  function cover(slug: string) {
    const story = stories.find(row => row.slug === slug);
    return photoFor(story?.cover, story?.coverMeta, lang);
  }
  function frame(slug: string, id: number) {
    const gallery = sets.find(row => row.slug === slug);
    const item = unwrapStrapiCollection<{ image: Media }>(gallery?.images)
      .find(row => unwrapStrapiSingle<Media>(row.image)?.id === id);
    return photoFor(item?.image, item, lang);
  }
  return {
    hero: frame(albums.street, 120),
    scenes: {
      work: cover(covers.work), school: cover(covers.school), hospital: cover(covers.hospital),
      city: frame(albums.city, 182), street: frame(albums.street, 126), nature: frame(albums.nature, 17),
    },
  };
}
