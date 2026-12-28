import { AiDisclosure } from "@/components/editorial-details";
import { ArticleComments } from "@/components/article-comments";
import { ReaderTools } from "@/components/reader-tools";
import { storyNote } from "@/components/story-note";
import { PUBLICATION_NOTE_POPULATE } from "@/lib/editorial";
import { articleLocations, articleReadingTime } from "@/lib/article-metadata";
import { localizeArticleStyle } from "@/lib/article-style";
import { notFound } from "next/navigation";
import { getArticleCanonicalLanguage, getArticleLanguages } from "@/lib/article-languages";
import { articleJsonLd, articleSeo } from "@/lib/article-seo";
import type { Metadata } from "next";
import { ArticleDocuments } from "@/components/article-documents";
import ctaStyles from "@/components/article-cta.module.css";
import { resolveArticleCta, type ArticleCta } from "@/lib/article-cta";
import { cache } from "react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArticleViewTracker } from "@/components/article-view-tracker";
import styles from "@/components/article-navigation.module.css";
import { SignalBlock } from "@/components/signal-block";
import { articleDisplayDate, localizeArticle, localizeAuthor, localizeTopic } from "@/lib/content";
import { getContentShareImage } from "@/lib/content-share-image";
import { EditorialPhoto } from "@/components/editorial-photo";
import { coverPlacement, displayedRatio, orientShareImage } from "@/lib/photo-orientation";
import { getFallbackArticleBySlug } from "@/lib/fallback-content";
import { ArticleRelatedGalleries } from "@/components/article-related-galleries";
import { getDictionary, getSectionLabel, resolveLang, withLang } from "@/lib/i18n";
import { isDemoContentEnabled } from "@/lib/runtime-content";
import {
  type ImageCreditDisplay,
  findImageCreditMatch,
  getImageCreditDisplay,
  normalizeImageCredits,
  resolveCoverImageCredit,
  resolveImageAlt,
  resolveImageCaption,
} from "@/lib/image-credits";
import { buildLocalizedUrl, buildSeoMetadata } from "@/lib/seo";
import { getHeaderSectionNavKey, getSectionHref, getSectionAliases, normalizeSectionRecord, normalizeSectionSlug } from "@/lib/sections";
import { getRichTextHtml } from "@/lib/richtext";
import { fetchSignalsForAnalysisArticle } from "@/lib/signals";
import { formatDisplayDate, getStrapiMediaUrl, strapiGet, unwrapStrapiCollection } from "@/lib/strapi";
import { getYouTubeEmbedUrl } from "@/lib/video";

type Author = {
  id: number;
  name: string;
  slug: string;
  bio?: string;
  bio_en?: string;
  bio_tr?: string;
  bio_fr?: string;
  bio_de?: string;
  photo?: {
    url?: string;
    formats?: {
      small?: { url?: string };
      thumbnail?: { url?: string };
    };
  };
};

type Article = {
  id: number;
  title: string;
  slug?: string;
  subtitle?: string;
  content: string;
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
  publishedAt: string;
  editorialDate?: string;
  section: string;
  focus?: string;
  style?: string;
  editorialUpdatedAt?: string;
  initialStyle?: "first" | "sections" | "off";
  commentsClosed?: boolean;
  aiData?: unknown;
  tags?: unknown;
  publicationNote?: unknown;
  videoEmbedUrl?: string;
  authors?: unknown;
  locations?: unknown;
  readingTime?: number;
  seo?: Record<string, unknown> | null;
  topics?: unknown;
  relatedArticles?: unknown;
  relatedGalleries?: unknown;
  coverMeta?: unknown;
  imageCredits?: unknown;
  bodyImages?: unknown;
  documents?: unknown;
  cta?: ArticleCta;
  cover?: {
    id?: number;
    url?: string;
    alternativeText?: string;
    caption?: string;
    width?: number;
    height?: number;
    formats?: {
      large?: { url?: string };
      medium?: { url?: string };
    };
  };
};

type NamedRelation = { id: number; slug?: string; name?: string };

const labels = {
  sr: ["Izmenjeno", "Stil", "Fokus", "Teme", "Lokacije", "Oznake", "Još od autora", "Slični tekstovi", "Profil autora"],
  en: ["Updated", "Style", "Focus", "Topics", "Locations", "Tags", "More by this author", "Related stories", "Author profile"],
  tr: ["Güncellendi", "Stil", "Odak", "Konular", "Konumlar", "Etiketler", "Yazarın diğer yazıları", "Benzer yazılar", "Yazar profili"],
  de: ["Aktualisiert", "Stil", "Fokus", "Themen", "Orte", "Schlagwörter", "Mehr vom Autor", "Ähnliche Texte", "Autorenprofil"],
  fr: ["Mis à jour", "Style", "Focus", "Thèmes", "Lieux", "Mots-clés", "Du même auteur", "Articles similaires", "Profil de l’auteur"],
  es: ["Actualizado", "Estilo", "Enfoque", "Temas", "Lugares", "Etiquetas", "Más del autor", "Textos relacionados", "Perfil del autor"],
  el: ["Ενημέρωση", "Ύφος", "Εστίαση", "Θέματα", "Τοποθεσίες", "Ετικέτες", "Από τον ίδιο συντάκτη", "Σχετικά κείμενα", "Προφίλ συντάκτη"],
  ar: ["حُدّث", "الأسلوب", "التركيز", "المواضيع", "المواقع", "الوسوم", "المزيد للكاتب", "مقالات ذات صلة", "ملف الكاتب"],
};

const titleFields = ["title", "title_en", "title_tr", "title_fr", "title_de", "title_es", "title_el", "title_ar", "slug", "section", "publishedAt", "editorialDate"];

const ARTICLE_DETAIL_POPULATE_QUERY = [
  ...["name", "slug", "bio", "bio_en", "bio_tr", "bio_fr", "bio_de", "bio_es", "bio_el", "bio_ar"]
    .map((field, index) => `populate[authors][fields][${index}]=${field}`),
  "populate[authors][populate][0]=photo",
  "populate[cover]=*",
  "populate[coverMeta][populate][0]=image",
  "populate[imageCredits][populate][0]=image",
  "populate[bodyImages][populate][0]=image",
  "populate[documents][populate][0]=pdfFile",
  "populate[cta]=*",
  "populate[seo]=*",
  PUBLICATION_NOTE_POPULATE,
  "populate[topics]=*",
  "populate[tags][fields][0]=name",
  ...["slug", "name", "name_en", "name_tr", "name_fr", "name_de", "name_es", "name_el", "name_ar", "latitude", "longitude", "active"].map((field, index) => `populate[locations][fields][${index}]=${field}`),
  "populate[relatedArticles][filters][publishedAt][$notNull]=true",
  ...titleFields.map((field, index) => `populate[relatedArticles][fields][${index}]=${field}`),
  "populate[relatedArticles][populate][coverMeta][fields][0]=rotation",
  "populate[relatedArticles][populate][cover]=*",
  "populate[relatedGalleries][filters][publishedAt][$notNull]=true",
  "populate[relatedGalleries][populate][images][populate][0]=image",
  "populate[relatedGalleries][populate][shareImage]=*",
].join("&");

const ARTICLE_CARDS_PATH = [
  "/api/articles?filters[publishedAt][$notNull]=true",
  ...titleFields.map((field, index) => `fields[${index}]=${field}`),
  "populate[cover]=*",
  "populate[coverMeta][fields][0]=rotation",
  "sort=publishedAt:desc",
  "pagination[withCount]=false",
].join("&");

const fetchArticleBySlug = cache(async (slug: string) => {
  const encodedSlug = encodeURIComponent(slug);
  const response = await strapiGet<{ data: unknown[] }>(
    `/api/articles?filters[slug][$eq]=${encodedSlug}&filters[publishedAt][$notNull]=true&${ARTICLE_DETAIL_POPULATE_QUERY}`
  );
  if ((!response || !Array.isArray(response.data)) && !isDemoContentEnabled()) throw new Error("Article temporarily unavailable");
  return unwrapStrapiCollection<Article>(response?.data).find(entry => entry.publishedAt && entry.slug === slug) || null;
});

function ArticleImageMeta({
  caption,
  credit,
  className,
}: {
  caption?: string;
  credit?: ImageCreditDisplay | null;
  className?: string;
}) {
  const hasCaption = typeof caption === "string" && caption.trim().length > 0;
  if (!hasCaption && !credit) return null;

  return (
    <figcaption className={["article-media__meta", className].filter(Boolean).join(" ")}>
      {hasCaption ? <p className="article-media__caption" dir="auto">{caption}</p> : null}
      {credit ? (
        <div className="article-media__credit" dir="auto">
          <span className="article-media__credit-prefix">{credit.prefix}:</span>
          <span className="article-media__credit-main">{credit.mainText}</span>
          {credit.preLinkText ? <span className="article-media__credit-extra">{credit.preLinkText}</span> : null}
          {credit.linkText && credit.linkUrl ? (
            <a
              className="article-media__credit-link"
              href={credit.linkUrl}
              target="_blank"
              rel="noreferrer noopener nofollow"
            >
              {credit.linkText}
            </a>
          ) : null}
          {credit.suffixText ? <span className="article-media__credit-extra">{credit.suffixText}</span> : null}
        </div>
      ) : null}
    </figcaption>
  );
}

function recommendations(excluded: Article[], candidates: Article[], limit: number) {
  const seenIds = new Set(excluded.map(item => item.id));
  const seenSlugs = new Set(excluded.map(item => item.slug));
  const result: Article[] = [];
  for (const story of candidates) {
    if (!story.publishedAt || !story.title?.trim() || !story.slug || seenIds.has(story.id) || seenSlugs.has(story.slug)) continue;
    seenIds.add(story.id);
    seenSlugs.add(story.slug);
    result.push(story);
    if (result.length === limit) break;
  }
  return result;
}

export async function generateMetadata({
  params,
  searchParams
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const directArticle = await fetchArticleBySlug(params.slug);
  const articleRecord = directArticle
    ? normalizeSectionRecord(localizeArticle(directArticle as Article, lang))
    : (isDemoContentEnabled() ? (() => {
        const fallbackArticle = getFallbackArticleBySlug(params.slug);
        return fallbackArticle ? normalizeSectionRecord(localizeArticle(fallbackArticle as Article, lang)) : undefined;
      })() : undefined);

  if (!articleRecord) notFound();

  const article = localizeArticle(articleRecord as Article, lang);
  const shareImage = getContentShareImage(
    article.cover?.url ? getStrapiMediaUrl(article.cover.url) : undefined,
    article.title,
    lang,
    coverPlacement(article).rotation
  );

  const metadata = buildSeoMetadata({
    lang,
    pathname: `/a/${params.slug}`,
    ...articleSeo(article, lang),
    image: shareImage.url,
    availableLanguages: getArticleLanguages(directArticle || articleRecord),
    canonicalLang: getArticleCanonicalLanguage(directArticle || articleRecord, lang),
    imageDetails: shareImage
  });
  return {
    ...metadata,
    openGraph: {
      ...metadata.openGraph,
      type: "article",
      publishedTime: article.publishedAt,
      section: getSectionLabel(article.section, lang),
      authors: unwrapStrapiCollection<Author>(article.authors).map(author => author.name).filter(Boolean),
    },
  };
}

export default async function ArticlePage({
  params,
  searchParams
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  let item: Article | undefined = (await fetchArticleBySlug(params.slug)) || undefined;

  if (!item) {
    const fallbackItem = isDemoContentEnabled() ? getFallbackArticleBySlug(params.slug) : null;

    if (fallbackItem) {
      item = {
        ...fallbackItem,
        content: fallbackItem.content || "",
        publishedAt: fallbackItem.publishedAt || "",
        section: fallbackItem.section || "analysis",
      };
    }
  }

  if (item) {
    item = normalizeSectionRecord(item);
  }

  if (!item) notFound();

  const localizedItem = localizeArticle(item, lang);
  const cta = resolveArticleCta(item.cta, lang);
  const displayDate = articleDisplayDate(item);
  const locations = articleLocations(item.locations, lang);
  const readingTime = articleReadingTime(item.readingTime, lang);
  const [updated, styleLabel, focusLabel, topicsLabel, locationsLabel, tagsLabel, moreLabel, relatedLabel, profileLabel] = labels[lang];
  const published = formatDisplayDate(displayDate, lang);
  const modified = item.editorialUpdatedAt && Date.parse(item.editorialUpdatedAt) > Date.parse(item.publishedAt)
    ? formatDisplayDate(item.editorialUpdatedAt, lang) : "";
  const topics = unwrapStrapiCollection<NamedRelation>(item.topics)
    .map(topic => localizeTopic(topic, lang)).filter(topic => topic.name?.trim() && topic.slug);
  const tags = unwrapStrapiCollection<NamedRelation>(item.tags).filter(tag => tag.name?.trim());
  const authors = unwrapStrapiCollection<Author>(item.authors).filter(author => author.name?.trim())
    .map(author => localizeAuthor(author, lang));
  const leadAuthor = authors[0];
  const leadAuthorPhotoUrl = leadAuthor?.photo?.url
    ? getStrapiMediaUrl(leadAuthor.photo.formats?.small?.url || leadAuthor.photo.formats?.thumbnail?.url || leadAuthor.photo.url)
    : "";
  const videoUrl = getYouTubeEmbedUrl(item.videoEmbedUrl, "article", { autoplay: false });
  const normalizedImageCredits = normalizeImageCredits(item.imageCredits, lang);
  const coverImageUrl = item.cover?.url
    ? getStrapiMediaUrl(item.cover.formats?.large?.url || item.cover.formats?.medium?.url || item.cover.url)
    : "";
  const coverMeta = resolveCoverImageCredit(item.coverMeta, lang);
  const coverPhoto = coverPlacement(item);
  const coverRatio = displayedRatio(coverPhoto);
  // Metadata attached to an older, different upload must never credit the new cover.
  const coverImageCredit = coverMeta && (!coverMeta.mediaId || !item.cover?.id || String(coverMeta.mediaId) === String(item.cover.id))
    ? coverMeta : findImageCreditMatch(coverImageUrl, normalizedImageCredits);
  const coverCaption = resolveImageCaption(coverImageCredit) || item.cover?.caption || "";
  const coverCreditDisplay = getImageCreditDisplay(coverImageCredit, lang);
  const coverAlt = resolveImageAlt({
    existingAlt: item.cover?.alternativeText,
    credit: coverImageCredit,
    articleTitle: localizedItem.title,
  });
  const articleHtml = getRichTextHtml(localizedItem.content, {
    lang,
    articleTitle: localizedItem.title,
    imageCredits: item.imageCredits,
    bodyImages: item.bodyImages,
    initialStyle: item.initialStyle ?? "first",
  });
  const readCards = (value: unknown) => unwrapStrapiCollection<Article>(value)
    .map(article => localizeArticle(article, lang));
  const manual = recommendations([item], readCards(item.relatedArticles), 6);
  const isAnalysisArticle = normalizeSectionSlug(item.section) === "analysis";
  const sectionFilters = getSectionAliases(item.section)
    .map((value, index) => `filters[$or][${index}][section][$eq]=${encodeURIComponent(value)}`).join("&");
  const [relatedRes, authorPostsRes, relatedSignals] = await Promise.all([
    manual.length >= 3 || !sectionFilters ? null : strapiGet<{ data: unknown[] }>(
      `${ARTICLE_CARDS_PATH}&${sectionFilters}&pagination[pageSize]=7`
    ),
    leadAuthor?.id ? strapiGet<{ data: unknown[] }>(
      `${ARTICLE_CARDS_PATH}&filters[authors][id][$eq]=${leadAuthor.id}&pagination[pageSize]=10`
    ) : null,
    isAnalysisArticle ? fetchSignalsForAnalysisArticle(lang, item.id, params.slug, 3) : [],
  ]);
  const related = recommendations([item], [...manual, ...readCards(relatedRes?.data)], Math.max(3, manual.length));
  const more = recommendations([item, ...related], readCards(authorPostsRes?.data), 3);
  const hasSidebar = !!leadAuthor || !!related.length;
  const canonical = buildLocalizedUrl(`/a/${params.slug}`, getArticleCanonicalLanguage(item, lang));
  const profile = leadAuthor?.slug ? withLang(`/author/${leadAuthor.slug}`, lang) : "";

  return (
    <>
      <SiteHeader
        lang={lang}
        currentPath={`/a/${params.slug}`}
        activeNav={getHeaderSectionNavKey(item.section)}
      />

      <main className="site-main">
        {item.publishedAt && getArticleCanonicalLanguage(item, lang) === lang ? (
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: articleJsonLd({
            article: localizedItem,
            authors,
            lang,
            slug: params.slug,
            section: getSectionLabel(item.section, lang),
            image: orientShareImage(coverImageUrl, coverPhoto.rotation),
          }) }} />
        ) : null}
        <ArticleViewTracker articleId={item.id} />
        <article className={styles.page}>
          <ReaderTools key={canonical} lang={lang} home={withLang("/", lang)} back={t.navHome}
            comments={t.commentsTitle} url={canonical} title={localizedItem.title} />
          <header>
            <figure className={styles.opening}>
              <div className={coverImageUrl ? styles.hero : styles.typeOnly}>
                {coverImageUrl && <EditorialPhoto
                  photo={coverPhoto}
                  naturalSize={!!coverRatio && (coverRatio < 1.15 || coverRatio > 2.6)}
                  src={coverImageUrl} alt={coverAlt}
                  className={styles.photo}
                  width={item.cover?.width} height={item.cover?.height}
                  draggable={false} data-protected-media="true"
                  data-downloadable={coverImageCredit?.downloadable ? "true" : undefined}
                  data-watermark={coverImageCredit?.watermark ? "true" : undefined}
                />}
                <div className={styles.heading}>
                  {item.section && <a href={withLang(getSectionHref(item.section), lang)} className={styles.kicker}>
                    {getSectionLabel(item.section, lang)}
                  </a>}
                  <h1>{localizedItem.title}</h1>
                </div>
              </div>
              {coverImageUrl && <ArticleImageMeta caption={coverCaption} credit={coverCreditDisplay} className={styles.credit} />}
              {coverImageUrl && <AiDisclosure value={coverImageCredit?.aiData} lang={lang} />}
            </figure>

            <div className={styles.summary}>
              {localizedItem.subtitle?.trim() && <p className={styles.intro}>{localizedItem.subtitle}</p>}
              <div className={styles.facts}>
                <div className={styles.byline}>
                  {authors.map((author, index) => <span key={author.id}>
                    {!index && leadAuthorPhotoUrl && <EditorialPhoto width="44" height="44" src={leadAuthorPhotoUrl} alt="" data-protected-media="true" />}
                    {author.slug ? <a href={withLang(`/author/${author.slug}`,lang)} rel="author">{author.name}</a> : author.name}
                  </span>)}
                  {published && <time dateTime={displayDate}>{published}</time>}
                  {modified && modified !== published && <span>{updated} <time dateTime={item.editorialUpdatedAt}>{modified}</time></span>}
                  {readingTime && <strong>{readingTime}</strong>}
                </div>
                <AiDisclosure value={item.aiData} lang={lang} />
                <dl>
                  {item.style?.trim() && <div><dt>{styleLabel}</dt><dd>{localizeArticleStyle(item.style, lang)}</dd></div>}
                  {localizedItem.focus?.trim() && <div><dt>{focusLabel}</dt><dd>{localizedItem.focus}</dd></div>}
                  {!!topics.length && <div><dt>{topicsLabel}</dt><dd>
                    {topics.map(topic => <a key={topic.id} href={withLang(`/topic/${topic.slug}`,lang)}>{topic.name}</a>)}
                  </dd></div>}
                  {!!locations.length && <div><dt>{locationsLabel}</dt><dd>
                    {locations.map(location => location.href
                      ? <a key={location.key} href={location.href}>{location.name}</a>
                      : <span key={location.key}>{location.name}</span>)}
                  </dd></div>}
                  {!!tags.length && <div><dt>{tagsLabel}</dt><dd>
                    {tags.map(tag => <a key={tag.id} rel="tag" href={withLang(`/search?q=${encodeURIComponent(tag.name!.trim())}#results`, lang)}>{tag.name}</a>)}
                  </dd></div>}
                </dl>
              </div>
            </div>
          </header>

          <div className={hasSidebar ? styles.layout : styles.solo}>
            <div className={styles.main}>
              {videoUrl && <div className="video-panel__frame">
                <iframe src={videoUrl} title={localizedItem.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen />
              </div>}
              <div id="article-flow">
                <div className={`article-richtext ${styles.prose}`} dangerouslySetInnerHTML={{ __html: articleHtml }} />
                {cta && <footer className={ctaStyles.footer}>
                  <a className={ctaStyles.link} href={cta.href}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M5 2h9l5 5v15H5zM14 2v6h5M8 12h8M8 16h6" />
                    </svg>
                    <span>{cta.label}</span>
                    <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M3 13 13 3M3 3h10v10" />
                    </svg>
                  </a>
                </footer>}
              </div>

              <ArticleDocuments value={item.documents} slug={params.slug} lang={lang} />
              {storyNote({ ...localizedItem, slug: params.slug }, lang, "article")}
              <ArticleRelatedGalleries value={item.relatedGalleries} lang={lang} />
              {isAnalysisArticle && <SignalBlock lang={lang} label={t.signalLabel} title={t.articleSignalTitle}
                signals={relatedSignals} ctaLabel={t.signalContextCta} variant="article" currentAnalysisSlug={params.slug} />}
            </div>

            {hasSidebar && <aside className={styles.context}>
              {leadAuthor && <section className={styles.author}>
                {leadAuthorPhotoUrl && <EditorialPhoto src={leadAuthorPhotoUrl} alt={leadAuthor.name}
                  loading="lazy" draggable={false} data-protected-media="true" />}
                <h2>{profile ? <a href={profile}>{leadAuthor.name}</a> : leadAuthor.name}</h2>
                {leadAuthor.bio && <p>{leadAuthor.bio}</p>}
                {profile && <a href={profile} className={styles.profile}>{profileLabel} <span aria-hidden="true">↗</span></a>}
              </section>}
              {!!more.length && <details className={styles.more}>
                <summary>{moreLabel}</summary>
                {more.map(post => <a href={withLang(`/a/${post.slug}`, lang)} key={post.id}>{post.title}</a>)}
              </details>}
              {!!related.length && <section className={styles.related}>
                <h2 className={styles.kicker}>{relatedLabel}</h2>
                {related.map(post => <a key={post.id} href={withLang(`/a/${post.slug}`, lang)}>
                  {post.cover?.url && <EditorialPhoto photo={coverPlacement(post)} frameRatio={1.65}
                    src={getStrapiMediaUrl(post.cover.formats?.medium?.url || post.cover.url)} alt=""
                    loading="lazy" draggable={false} data-protected-media="true" />}
                  <small>{formatDisplayDate(articleDisplayDate(post), lang)}</small>
                  <h3>{post.title} <span aria-hidden="true">↗</span></h3>
                </a>)}
              </section>}
            </aside>}
          </div>
          <ArticleComments articleId={item.id} slug={params.slug} lang={lang} closed={item.commentsClosed} />
        </article>
      </main>
      <SiteFooter lang={lang} t={t} />
    </>
  );
}
