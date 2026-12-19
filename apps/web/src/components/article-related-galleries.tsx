import { getGalleryCopy, getGalleryHref, normalizeGalleryCollection } from "@/lib/galleries";
import { withLang, type Lang } from "@/lib/i18n";
import { EditorialPhoto } from "@/components/editorial-photo";

export function ArticleRelatedGalleries({ value, lang }: { value: unknown; lang: Lang }) {
  const galleries = normalizeGalleryCollection(value, lang).filter(gallery => gallery.publishedAt);
  if (!galleries.length) return null;

  const copy = getGalleryCopy(lang);
  return (
    <section className="section-block article-related-galleries">
      <h2 className="section-title">
        {galleries.length === 1 ? copy.relatedGalleryLabel : copy.relatedGalleriesLabel}
      </h2>
      <div className="gallery-inline-grid">
        {galleries.map(gallery => {
          const cover = gallery.coverImage;
          const src = cover?.src || gallery.shareImageUrl;
          return (
            <a key={gallery.id} className="gallery-inline-card" href={withLang(getGalleryHref(gallery.slug), lang)}>
              {src && (
                <div className="gallery-inline-card__media">
                  <EditorialPhoto
                    frameRatio={16 / 9}
                    photo={cover || { rotation: gallery.shareImageRotation }}
                    src={src}
                    alt={cover?.alt || ""}
                    style={cover ? undefined : { objectFit: "contain" }}
                    className="gallery-inline-card__image"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    data-protected-media="true"
                    data-downloadable={cover?.downloadable ? "true" : undefined}
                    data-watermark={cover?.watermark ? "true" : undefined}
                  />
                </div>
              )}
              <h3><bdi>{gallery.title}</bdi></h3>
            </a>
          );
        })}
      </div>
    </section>
  );
}
