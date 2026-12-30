import type { Metadata } from "next";
import { SectionTitle } from "@/components/section-title";
import { GalleryLightbox } from "@/components/gallery-lightbox";
import { galleryFrames, galleryLabels, galleryPlace } from "@/lib/gallery-reader";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import styles from "@/components/gallery-pages.module.css";
import {
  fetchGalleryArchive,
  formatGalleryImageCount,
  getGalleryCopy,
  getGalleryHref,
} from "@/lib/galleries";
import { getDictionary, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";
import { formatDisplayDate } from "@/lib/strapi";

function compactDescription(value?: string | null, maxLength = 146) {
  const paragraph = value?.split(/\n+/).map((part) => part.trim()).find(Boolean);
  if (!paragraph || paragraph.length <= maxLength) return paragraph || null;
  const boundary = paragraph.lastIndexOf(" ", maxLength);
  return `${paragraph.slice(0, boundary > 0 ? boundary : maxLength).trimEnd()}…`;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const copy = getGalleryCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/galerije",
    title: buildPageTitle(copy.label),
    description: copy.intro,
  });
}

export default async function GalleriesPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getGalleryCopy(lang);
  const labels = galleryLabels(lang);
  const galleries = await fetchGalleryArchive(lang);

  return <>
    <SiteHeader lang={lang} currentPath="/galerije" activeNav="archive" />
    <main className={styles.shell}>
      <div className={styles.heading}>
        <SectionTitle title={copy.title}/>
        <span className={styles.cap}>{labels.reports}</span>
      </div>
      {!galleries.length && <section className="panel empty-state gallery-empty-state">
        <h2>{copy.emptyTitle}</h2>
        <p>{copy.emptyCopy}</p>
      </section>}
      <div data-gallery-archive>
        {galleries.map(gallery => {
          const albumHref = withLang(getGalleryHref(gallery.slug), lang);
          const date = formatDisplayDate(gallery.galleryDate || gallery.publishedAt, lang);
          const place = galleryPlace(gallery.locationSummary);
          const summary = compactDescription(gallery.description);
          const byline = [gallery.photographerLine, formatGalleryImageCount(gallery.images.length, lang)];
          return <article key={gallery.id} id={"album-"+gallery.slug} tabIndex={-1} className={styles.album} aria-label={gallery.title}>
            <div className={styles.series}>
              {(place || date) && <span className={styles.cap}>{[place,date].filter(Boolean).join(" · ")}</span>}
              <h2><a href={albumHref}>{gallery.title}</a></h2>
              {summary && <p>{summary}</p>}
              <div>{byline.filter(Boolean).join(" · ")}</div>
            </div>
            {gallery.images.length
              ? <GalleryLightbox albumHref={albumHref} title={gallery.title} images={galleryFrames(gallery.images)}
                  lang={lang} closeLabel={copy.closeLabel} place={place}/>
              : <a className={styles.underline} href={albumHref}>{labels.open}</a>}
          </article>;
        })}
      </div>
    </main>
    <SiteFooter lang={lang} t={t}/>
  </>;
}
