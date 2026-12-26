import { EditorialMagazine, type MagazineStory } from "@/components/editorial-magazine";
import { EditorialFrames, type FrameStory } from "@/components/editorial-frames";
import { DesktopGalleryPreview } from "@/components/desktop-gallery-preview";
import { AuthorPortraits, CurrentCover } from "@/components/homepage-portraits";
import type { HomepageGalleryPreview } from "@/lib/galleries";
import type { Lang } from "@/lib/i18n";
import type { RailAuthor, RailStory } from "@/lib/homepage-rail";
import styles from "./homepage-sidebar.module.css";

type HomepageSidebarProps = {
  lang: Lang;
  magazineStories: MagazineStory[];
  framesStories: FrameStory[];
  galleries: HomepageGalleryPreview[];
  currentLabel: string;
  currentItems: RailStory[];
  mostReadLabel: string;
  mostReadItems: RailStory[];
  authorLabel: string;
  authors: RailAuthor[];
};

function Current({ items, label }: { items: RailStory[]; label: string }) {
  if (!items.length) return null;
  return (
    <section className={`${styles.list} ${styles.current}`} data-home-current aria-label={label}>
      <h2 className={styles.head}>{label}</h2>
      <ol role="list">
        {items.slice(0, 3).map(({ title, href, external, published, cover }, index) => {
          const date = published && <time dateTime={published.iso}>{index === 0 ? published.full : published.short}</time>;
          const caption = <span className={styles.title} dir="auto">{title}</span>;
          return (
            <li key={href}>
              <a className={styles.row} href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
                {index === 0 ? (
                  <>
                    <span className={styles.text}>
                      {date && <span className={styles.meta}>{date}</span>}
                      {caption}
                    </span>
                    {cover && <CurrentCover key={cover.src} {...cover} />}
                  </>
                ) : <>{date}{caption}</>}
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function MostRead({ items, label, lang }: { items: RailStory[]; label: string; lang: Lang }) {
  if (!items.length) return null;
  const rank = new Intl.NumberFormat(lang, { minimumIntegerDigits: 2, useGrouping: false });
  return (
    <section className={`${styles.list} ${styles.ranked}`} data-home-ranked aria-label={label}>
      <h2 className={styles.head}>{label}</h2>
      <ol role="list">
        {items.slice(0, 5).map(({ href, title }, index) => (
          <li key={href}>
            <a className={styles.row} href={href}>
              <span className={styles.place} aria-hidden="true" dir="ltr">{rank.format(index + 1)}</span>
              <span className={styles.title} dir="auto">{title}</span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HomepageSidebar({
  lang, currentLabel, currentItems, mostReadLabel, mostReadItems, authorLabel, authors, magazineStories, framesStories, galleries
}: HomepageSidebarProps) {
  return (
    <aside className={`homepage-sidebar ${styles.rail}`}>
      <Current items={currentItems} label={currentLabel} />
      <MostRead items={mostReadItems} label={mostReadLabel} lang={lang} />
      {authors.length > 0 && <AuthorPortraits lang={lang} label={authorLabel} authors={authors} />}
      <EditorialMagazine lang={lang} stories={magazineStories} />
      <EditorialFrames lang={lang} stories={framesStories} />
      <DesktopGalleryPreview lang={lang} galleries={galleries} />
    </aside>
  );
}
