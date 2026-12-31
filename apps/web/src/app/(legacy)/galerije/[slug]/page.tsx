import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Arrow, FrameCounter } from "@/components/gallery-controls";
import { galleryLabels, galleryFrames, galleryPlace, readFrame } from "@/lib/gallery-reader";
import { GalleryInfo, GalleryLightbox } from "@/components/gallery-lightbox";
import { EditorialPhoto } from "@/components/editorial-photo";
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
import { displayedRatio } from "@/lib/photo-orientation";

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
        {copyrightNote && <aside className={styles.usage} data-gallery-note="">
          <span className={styles.cap}>{copy.copyrightLabel}</span>
          <p>{copyrightNote}</p>
        </aside>}

        {gallery.relatedArticles.length > 0 && (
          <section className={styles.related} aria-labelledby="related-title" data-gallery-related="">
            <h2 id="related-title">{copy.relatedArticlesLabel}<span aria-hidden="true">.</span></h2>
            {gallery.relatedArticles.map(article => (
              <article key={article.id}>
                <a href={withLang(`/a/${article.slug}`, lang)} className={styles.story}
                  data-portrait={article.coverUrl && (displayedRatio(article.photo) ?? 1) < 1 ? "" : undefined}>
                  {article.coverUrl && <EditorialPhoto src={article.coverUrl} photo={article.photo} alt=""
                    frameRatio={1.6} loading="lazy" draggable={false} data-protected-media="true"
                    className={styles.storyPhoto}/>}
                  <div className={styles.storyText}>
                    <div className={styles.storyMeta}>
                      {article.section && <span className={styles.cap}>{getSectionLabel(article.section, lang)}</span>}
                      {article.publishedAt && <time>{formatDisplayDate(articleDisplayDate(article), lang)}</time>}
                    </div>
                    <h3>{article.title}</h3>
                    {article.subtitle && <p>{article.subtitle}</p>}
                    <div className={styles.storyEnd}>
                      {article.author && <bdi>{article.author}</bdi>}
                      <span className={styles.underline}>{t.readStory} <Arrow/></span>
                    </div>
                  </div>
                </a>
              </article>
            ))}
          </section>
        )}
        <div className={styles.footer}>
          <a href={archive}>{labels.all}</a>
          <a href="#album">{labels.top} ↑</a>
        </div>
      </main>
      <SiteFooter lang={lang} t={t}/>
    </>
  );
}
