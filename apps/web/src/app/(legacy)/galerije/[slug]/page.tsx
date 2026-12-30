import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Arrow, FrameCounter } from "@/components/gallery-controls";
import { galleryLabels, galleryFrames, galleryPlace, readFrame } from "@/lib/gallery-reader";
import { GalleryInfo, GalleryLightbox } from "@/components/gallery-lightbox";
import { AiDisclosure } from "@/components/editorial-details";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import styles from "@/components/gallery-pages.module.css";
import {
  fetchGalleryBySlug,
  fetchGallerySequence,
  getGalleryHref,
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
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getGalleryCopy(lang);
  const labels = galleryLabels(lang);
  const [gallery, sequence] = await Promise.all([
    fetchGalleryBySlug(params.slug, lang),
    fetchGallerySequence(lang).catch(() => []),
  ]);
  if (!gallery) notFound();

  const copyrightNote = gallery.images.find(image => image.credit?.showCredit && image.credit.copyrightNotice)?.credit?.copyrightNotice;
  const date = formatDisplayDate(gallery.galleryDate || gallery.publishedAt, lang);
  const place = galleryPlace(gallery.locationSummary);
  const archive = withLang("/galerije",lang)+"#album-"+gallery.slug;
  const current = sequence.findIndex(album => album.slug === gallery.slug);
  const adjacent = (step: number) => sequence[(current + step + sequence.length) % sequence.length];
  const count = formatGalleryImageCount(gallery.images.length, lang);
  return (
    <>
      <SiteHeader lang={lang} currentPath={`/galerije/${params.slug}`} activeNav="archive"/>
      <main id="album" className={styles.shell}>
        <div className={styles.between}>
          <a className={styles.backLink} href={archive}><Arrow back/>{labels.all}</a>
          {current >= 0 && sequence.length>1 && <nav className={styles.steps} aria-label={labels.all} data-album-nav>
            <a className={styles.box} href={withLang(getGalleryHref(adjacent(-1).slug),lang)} aria-label={labels.prevAlbum+" · "+adjacent(-1).title}><Arrow back/></a>
            <FrameCounter index={current} length={sequence.length}/>
            <a className={styles.box} href={withLang(getGalleryHref(adjacent(1).slug),lang)} aria-label={labels.nextAlbum+" · "+adjacent(1).title}><Arrow/></a>
          </nav>}
        </div>

        <div className={styles.intro}>
          {(place || date) && <span className={styles.cap}>{[place,date].filter(Boolean).join(" · ")}</span>}
          <h1 className={styles.detailTitle} id="gallery-title">
            {gallery.title.trim().replace(/\.+$/u,"")}<span aria-hidden="true">.</span>
          </h1>
          <div className={styles.byline}>
            {gallery.photographerLine && <b>{gallery.photographerLine}</b>}
            <span>{count}</span>
            {(gallery.description || gallery.locationSummary) &&
              <GalleryInfo label={labels.about} close={copy.closeLabel} title={gallery.title}>
                {gallery.description.split(/\n+/).map(p=>p.trim()).filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}
                <p>{[gallery.photographerLine,gallery.locationSummary,date].filter(Boolean).join(" · ")}</p>
              </GalleryInfo>}
          </div>
        </div>

        {gallery.images.length ?
          <GalleryLightbox key={gallery.slug} images={galleryFrames(gallery.images)} title={gallery.title}
            lang={lang} closeLabel={copy.closeLabel} place={place}
            initialIndex={readFrame(searchParams.frame, gallery.images.length)}/>
          : <p>{copy.emptyTitle}</p>}
        <AiDisclosure value={gallery.aiData} lang={lang}/>
        {gallery.topics.length>0 && <div className={styles.detailTopics}>
          {gallery.topics.map(topic => <a key={topic.slug} href={withLang(`/topic/${topic.slug}`,lang)}>{topic.name}</a>)}
        </div>}
        <div className={styles.footer}>
          <a href={archive}>{labels.all}</a>
          <a href="#album">{labels.top} ↑</a>
        </div>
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
              {gallery.relatedArticles.map((article) => (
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
      </main>
      <SiteFooter lang={lang} t={t}/>
    </>
  );
}
