import { canonicalAuthorSlug } from "@/lib/author-aliases";
import { homepageCoverFields } from "@/lib/editorial";
import { articleDisplayDate, localizeArticle } from "@/lib/content";
import { isLang, withLang, type Lang } from "@/lib/i18n";
import { resolveCoverImageCredit } from "@/lib/image-credits";
import { coverPlacement, type PhotoPlacement } from "@/lib/photo-orientation";
import { getStrapiMediaUrl, strapiGet, unwrapStrapiCollection, unwrapStrapiSingle } from "@/lib/strapi";

type Media = {
  url?: string;
  alternativeText?: string;
  caption?: string;
  formats?: Partial<Record<"small" | "medium" | "thumbnail", { url?: string; width?: number }>>;
};
type Post = { id: number; title: string; slug: string };
type Story = Post & { publishedAt: string; editorialDate?: string; cover?: Media; coverMeta?: unknown; authors?: unknown };
type Person = { name: string; slug: string; photo?: unknown; publicProfile?: unknown };
type Profile = { slug: string; isActive?: boolean; portfolioEnabled?: boolean; portrait?: unknown } &
  Partial<Record<"role" | `role_${Lang}`, string>>;
type Selection = { link?: string; title?: string };
type Portrait = { src: string; thumbnail: string; alt: string; srcSet?: string };
export type RailAuthor = {
  name: string; slug: string; initials: string; role: string; profileHref: string;
  portrait?: Portrait; posts: Post[];
};
export type RailStory = {
  href: string; title: string; external?: boolean;
  published?: { iso: string; full: string; short: string };
  cover?: { src: string; alt: string; caption?: string; photo: PhotoPlacement };
};

function portrait(value: unknown): Portrait | undefined {
  const image = unwrapStrapiSingle<Media>(value);
  if (!image?.url) return;
  const src = getStrapiMediaUrl(image.formats?.medium?.url || image.formats?.small?.url || image.url);
  const { medium, small, thumbnail } = image.formats ?? {};
  const srcSet = small?.url && small.width && medium?.url && medium.width && medium.width > small.width
    ? `${getStrapiMediaUrl(small.url)} ${small.width}w, ${getStrapiMediaUrl(medium.url)} ${medium.width}w`
    : undefined;
  return { src, srcSet, thumbnail: getStrapiMediaUrl(thumbnail?.url || small?.url) || src, alt: image.alternativeText?.trim() || "" };
}

// Keep the public directory accessible even when someone's last byline predates
// the homepage feed or their portfolio isn't enabled.
export function buildAuthors(directory: unknown, people: unknown, articles: PostWithBylines[], lang: Lang) {
  const profiles = new Map(unwrapStrapiCollection<Profile>(people)
    .filter(p => p.slug && p.isActive !== false && p.portfolioEnabled !== false)
    .map(p => [p.slug, p]));
  const persons = new Map<string, Person>();
  const authors = new Map<string, RailAuthor>();
  for (const person of unwrapStrapiCollection<Person>(directory)) {
    if (person.slug && person.name?.trim()) persons.set(canonicalAuthorSlug(person.slug), person);
  }
  function add(person: Person) {
    const slug = canonicalAuthorSlug(person.slug);
    const existing = authors.get(slug);
    if (existing) return existing;
    const linked = unwrapStrapiSingle<Profile>(person.publicProfile);
    const profile = profiles.get(linked?.slug || slug);
    const author: RailAuthor = {
      slug, name: person.name.trim(),
      initials: person.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase(),
      role: (lang !== "sr" && profile?.[`role_${lang}`]?.trim()) || profile?.role?.trim() || "",
      portrait: portrait(profile?.portrait) || portrait(person.photo),
      profileHref: withLang(profile ? "/people/" + profile.slug : "/author/" + slug, lang),
      posts: [],
    };
    authors.set(slug, author);
    return author;
  }
  for (const article of articles) {
    for (const byline of unwrapStrapiCollection<Person>(article.authors)) {
      if (!byline.slug) continue;
      const person = persons.get(canonicalAuthorSlug(byline.slug)) || byline;
      if (!person.name?.trim()) continue;
      const { posts } = add(person);
      if (posts.length < 2 && article.title?.trim() && article.slug && !posts.some(p => p.id === article.id)) {
        posts.push({ id: article.id, title: article.title, slug: article.slug });
      }
    }
  }
  persons.forEach(add);
  return Array.from(authors.values());
}

type PostWithBylines = Post & { authors?: unknown };

// Select only titles and bylines for older stories. Each page is shared by all
// authors still missing a second article, regardless of the number of portraits.
export async function completeAuthorPosts(authors: RailAuthor[], lang: Lang) {
  const fields = ["slug", "title", ...(lang === "sr" ? [] : ["title_" + lang])];
  const missing = new Map(authors.filter(a => a.posts.length < 2).map(a => [a.slug, a.posts]));
  if (!missing.size) return;
  const query = [
    "filters[publishedAt][$notNull]=true", "sort[0]=publishedAt:desc", "sort[1]=id:desc",
    ...fields.map((field, i) => "fields[" + i + "]=" + field),
    "populate[authors][fields][0]=slug",
    ...Array.from(missing.keys(), (slug, i) => "filters[authors][slug][$in][" + i + "]=" + encodeURIComponent(slug))
  ].join("&");
  for (let start = 0; missing.size; start += 100) {
    const page = await strapiGet<{ data: unknown[] }>("/api/articles?" + query + "&start=" + start + "&limit=100&withCount=false");
    const rows = unwrapStrapiCollection<PostWithBylines>(page);
    for (const row of rows) {
      const { title, slug, id } = localizeArticle(row, lang);
      if (!title?.trim() || !slug) continue;
      for (const author of unwrapStrapiCollection<Person>(row.authors)) {
        if (!author.slug) continue;
        const key = canonicalAuthorSlug(author.slug);
        const posts = missing.get(key);
        if (!posts || posts.some(p => p.id === id)) continue;
        posts.push({ id, title, slug });
        if (posts.length === 2) missing.delete(key);
      }
    }
    if (rows.length < 100) break;
  }
}

export function coverText(article: Pick<Story, "cover" | "coverMeta">, lang: Lang) {
  const credit = resolveCoverImageCredit(article.coverMeta, lang);
  return {
    alt: credit?.altText || article.cover?.alternativeText?.trim() || "",
    caption: credit?.caption || article.cover?.caption?.trim() || undefined,
  };
}

export function railDate(article: Pick<Story, "publishedAt" | "editorialDate">, lang: Lang) {
  const iso = articleDisplayDate(article);
  if (!iso || !Number.isFinite(Date.parse(iso))) return;
  const format = (month: "long" | "short") => new Intl.DateTimeFormat(lang === "sr" ? "sr-Latn-RS" : lang, {
    timeZone: "Europe/Belgrade", day: "numeric", month,
  }).format(new Date(iso));
  return { iso, full: format("long"), short: format("short") };
}

function destination(raw: string | undefined, lang: Lang) {
  if (!raw?.trim()) return;
  try {
    const url = new URL(raw.trim(), "https://avangarda.media");
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return;
    if (!["avangarda.media", "www.avangarda.media"].includes(url.host)) return { href: url.href, external: true };
    const segments = url.pathname.split("/").filter(Boolean);
    if (isLang(segments[0])) segments.shift();
    const slug = segments.length === 2 && segments[0] === "a" ? decodeURIComponent(segments[1]) : undefined;
    return { href: withLang(url.pathname + url.search + url.hash, lang), slug };
  } catch { return; }
}

// A homepage component ID identifies the row, not the article. Resolve the
// localized link before assigning dates and covers, even for reordered rows.
export async function currentStories(selection: Selection[], latest: Story[], lang: Lang) {
  const index = new Map(latest.map(article => [article.slug, article]));
  const items = [...selection, ...latest.map(item => ({ link: "/a/" + item.slug, title: item.title }))]
    .flatMap(item => {
      const target = destination(item.link, lang);
      return target ? [{ ...target, title: item.title?.trim() }] : [];
    });
  const absent = [...new Set(items.flatMap(item => item.slug && !index.has(item.slug) ? [item.slug] : []))];
  if (absent.length) {
    const fields = ["slug", "title", "publishedAt", "editorialDate", ...(lang === "sr" ? [] : ["title_" + lang])];
    const query = [
      "filters[publishedAt][$notNull]=true", "limit=" + absent.length, "withCount=false",
      ...absent.map((slug, i) => "filters[slug][$in][" + i + "]=" + encodeURIComponent(slug)),
      ...fields.map((field, i) => "fields[" + i + "]=" + field),
      ...homepageCoverFields(lang),
    ].join("&");
    const result = await strapiGet<{ data: unknown[] }>("/api/articles?" + query);
    for (const article of unwrapStrapiCollection<Story>(result)) {
      if (article.slug && article.publishedAt) index.set(article.slug, localizeArticle(article, lang));
    }
  }
  const output = new Map<string, RailStory>();
  for (const item of items) {
    const key = item.slug ? "article:" + item.slug : item.href;
    if (output.has(key)) continue;
    const match = item.slug ? index.get(item.slug) : undefined;
    const title = item.title || match?.title;
    if (!title || (item.slug && !match)) continue;
    const cover = match?.cover;
    output.set(key, {
      href: item.href, title, external: item.external, published: match && railDate(match, lang),
      cover: output.size || !match || !cover?.url ? undefined : {
        src: getStrapiMediaUrl(cover.formats?.small?.url || cover.formats?.thumbnail?.url || cover.url),
        ...coverText(match, lang), photo: coverPlacement(match),
      },
    });
    if (output.size === 3) break;
  }
  return Array.from(output.values());
}
