import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { GalleryLightbox } from "@/components/gallery-lightbox";
import { AiDisclosure } from "@/components/editorial-details";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import styles from "@/components/gallery-pages.module.css";
import {
  fetchGalleryBySlug,
  formatGalleryImageCount,
  getGalleryCopy,
  getGallerySeoDescription,
  getGallerySeoImage,
} from "@/lib/galleries";
import { getDictionary, getSectionLabel, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata, SITE_OG_IMAGE } from "@/lib/seo";
import { formatDisplayDate } from "@/lib/strapi";
import { articleDisplayDate } from "@/lib/content";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const copy = getGalleryCopy(lang);
  const gallery = await fetchGalleryBySlug(params.slug, lang);

  if (!gallery) {
    return buildSeoMetadata({
      lang,
      pathname: `/galerije/${params.slug}`,
      title: buildPageTitle(copy.label),
      description: copy.intro,
    });
  }

  return buildSeoMetadata({
    lang,
    pathname: `/galerije/${params.slug}`,
    availableLanguages: gallery.availableLanguages,
    canonicalLang: gallery.availableLanguages?.includes(lang) === false ? "sr" : lang,
    title: gallery.seoTitle || buildPageTitle(gallery.title),
    description: getGallerySeoDescription(gallery),
    image: getGallerySeoImage(gallery) || SITE_OG_IMAGE,
  });
}

export default async function GalleryPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const getCompactMetaLine = (value?: string | null, maxLength = 120) => {
    if (!value) return null;

    const firstSentence =
      value
        .split(/[\n.]+/)
        .map((part) => part.trim())
        .find(Boolean) || value;

    if (firstSentence.length <= maxLength) return firstSentence;

    const softBreak = firstSentence.lastIndexOf(",", maxLength);
    const cutIndex = softBreak > 56 ? softBreak : firstSentence.lastIndexOf(" ", maxLength);
    const safeIndex = cutIndex > 0 ? cutIndex : maxLength;

    return `${firstSentence.slice(0, safeIndex).trim()}…`;
  };

  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getGalleryCopy(lang);
  const gallery = await fetchGalleryBySlug(params.slug, lang);

  if (!gallery) {
    notFound();
  }

  const copyrightNote = gallery.images
    .map((image) => image.credit?.copyrightNotice?.trim() || "")
    .find(Boolean);
  const introParagraphs = gallery.description
    ? gallery.description
        .split(/\n+/)
        .map((part) => part.trim())
        .filter(Boolean)
    : [];
  const compactLocationLine = getCompactMetaLine(gallery.locationSummary);

  return (
    <>
      <SiteHeader lang={lang} currentPath={`/galerije/${params.slug}`} activeNav="archive" />

      <main className="site-main">
        <div className={`page-shell ${styles.shell}`}>
          <section className={`panel ${styles.detailIntro}`} aria-labelledby="gallery-title">
            <div className={styles.detailActions}>
              <a className={styles.backLink} href={withLang("/galerije", lang)}>
                <span className={styles.backIcon} aria-hidden="true">←</span>
                {copy.backToArchive}
              </a>
            </div>

            <h1 className={styles.detailTitle} id="gallery-title">{gallery.title}</h1>

            <dl className={styles.detailMeta}>
              {gallery.galleryDate || gallery.publishedAt ? (
                <div>
                  <dt>{copy.dateLabel}</dt>
                  <dd>{formatDisplayDate(gallery.galleryDate || gallery.publishedAt, lang)}</dd>
                </div>
              ) : null}
              {compactLocationLine ? (
                <div>
                  <dt>{copy.locationLabel}</dt>
                  <dd>{compactLocationLine}</dd>
                </div>
              ) : null}
              {gallery.photographerLine ? (
                <div>
                  <dt>{copy.photographerLabel}</dt>
                  <dd>{gallery.photographerLine}</dd>
                </div>
              ) : null}
              <div>
                <dt className={styles.srOnly}>{copy.label}</dt>
                <dd>{formatGalleryImageCount(gallery.images.length, lang)}</dd>
              </div>
            </dl>

            <div className={styles.detailCopy}>
              {introParagraphs.length
                ? introParagraphs.map((paragraph, index) => (
                    <p key={`${gallery.id}-intro-${index}`}>
                      {paragraph}
                    </p>
                  ))
                : null}
            </div>

            <AiDisclosure value={gallery.aiData} lang={lang} />
            {gallery.topics.length ? (
              <div className={styles.detailTopics}>
                {gallery.topics.map((topic) => (
                  <a key={topic.slug} href={withLang(`/topic/${topic.slug}`, lang)}>
                    {topic.name}
                  </a>
                ))}
              </div>
            ) : null}
          </section>

          <section className={styles.photoStage} aria-labelledby="gallery-photographs-heading">
            <h2 className={styles.srOnly} id="gallery-photographs-heading">{copy.label}</h2>
            <GalleryLightbox images={gallery.images} copy={copy} lang={lang} />
          </section>

          {copyrightNote ? (
            <section className="panel info-card gallery-copyright-card">
              <span className="eyebrow">{copy.copyrightLabel}</span>
              <p>{copyrightNote}</p>
            </section>
          ) : null}

          {gallery.relatedArticles.length ? (
            <section className="section-block gallery-related-articles">
              <div className="section-header">
                <div>
                  <span className="eyebrow">{copy.relatedArticlesLabel}</span>
                  <h2 className="section-title">{copy.relatedArticlesLabel}</h2>
                </div>
              </div>

              <div className="article-next__grid">
                {gallery.relatedArticles.slice(0, 4).map((article) => (
                  <a key={article.id} href={withLang(`/a/${article.slug}`, lang)} className="panel article-card article-card--compact">
                    <div>
                      <div className="article-card__meta">
                        {article.section ? <span>{getSectionLabel(article.section, lang)}</span> : null}
                        {article.publishedAt ? <span>{formatDisplayDate(articleDisplayDate(article), lang)}</span> : null}
                        {article.author ? <span>{article.author}</span> : null}
                      </div>
                      <h3 className="article-card__title">{article.title}</h3>
                      {article.subtitle ? <p className="article-card__subtitle">{article.subtitle}</p> : null}
                    </div>
                    <span className="button-secondary">{t.readStory}</span>
                  </a>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
