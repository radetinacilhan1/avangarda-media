import type { Metadata } from "next";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { articleDisplayDate, getAuthorLabel } from "@/lib/content";
import { getArchiveCopy } from "@/lib/archive-copy";
import { getDictionary, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";
import { normalizeSectionSlug } from "@/lib/sections";
import { SearchHit, searchContent } from "@/lib/search";
import { formatDisplayDate } from "@/lib/strapi";

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/search",
    noIndex: true,
    title: buildPageTitle(t.searchTitlePage),
    description: t.searchCopyPage,
  });
}

export default async function SearchPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const q = typeof searchParams.q === "string" ? searchParams.q : "";
  const section = normalizeSectionSlug(typeof searchParams.section === "string" ? searchParams.section : "");
  const year = typeof searchParams.year === "string" ? searchParams.year : "";
  const hasSearchState = Boolean(q || section || year);
  const data = hasSearchState
    ? await searchContent({ q, section, year, lang, page: Number(searchParams.page) })
    : { hits: [] as SearchHit[], total: 0, page: 1, pageCount: 1 };
  const copy = getArchiveCopy(lang);
  const pageHref = (page: number) => {
    const params = new URLSearchParams({ page: String(page) });
    if (q) params.set("q", q);
    if (section) params.set("section", section);
    if (year) params.set("year", year);
    return withLang(`/search?${params}#results`, lang);
  };

  return (
    <>
      <SiteHeader lang={lang} currentPath="/search" searchQuery={q} />

      <main className="site-main">
        <div className="page-shell">
          <section className="panel subpage-hero">
            <span className="eyebrow">{t.searchLabel}</span>
            <h1 className="subpage-hero__title">{t.searchTitlePage}</h1>
            <p className="subpage-hero__copy">{t.searchCopyPage}</p>
          </section>

          <section className="panel info-card">
            <form action={withLang("/search", lang)} method="get" className="search-form">
              <input className="field" name="q" defaultValue={q} placeholder={t.searchPlaceholder} aria-label={t.searchLabel} />
              <select className="select" name="section" defaultValue={section} aria-label={t.allSections}>
                <option value="">{t.allSections}</option>
                <option value="front">{t.sectionNews}</option>
                <option value="analysis">{t.sectionAnalysis}</option>
                <option value="interview">{t.sectionInterview}</option>
                <option value="column">{t.sectionColumn}</option>
              </select>
              <input className="field" name="year" defaultValue={year} placeholder={t.searchYear} aria-label={t.searchYear} />
              <button className="button-ghost" type="submit">{t.searchButton}</button>
            </form>
          </section>

          <section className="section-block" id="results">
            <div className="section-header">
              <div>
                <span className="eyebrow">{t.searchResults}</span>
                <h2 className="section-title">{data.total ? `${data.total} ${t.searchResults.toLowerCase()}` : hasSearchState ? t.searchNone : t.searchStart}</h2>
              </div>
              {data.pageCount > 1 && <span>{copy.pageLabel} {data.page} / {data.pageCount}</span>}
            </div>

            {data.hits.length ? (
              <div className="page-grid">
                {data.hits.map((hit) => (
                  <a
                    key={hit.id}
                    href={hit.href}
                    className="panel article-card"
                    target={hit.external ? "_blank" : undefined}
                    rel={hit.external ? "noopener noreferrer" : undefined}
                  >
                    <div>
                      <div className="article-card__meta">
                        <span>{hit.typeLabel}</span>
                        {hit.contextLabel ? <span>{hit.contextLabel}</span> : null}
                        {hit.publishedAt ? <span>{formatDisplayDate(hit.type === "article" ? articleDisplayDate(hit) : hit.publishedAt, lang)}</span> : null}
                        {getAuthorLabel(hit.authors) ? <span>{getAuthorLabel(hit.authors)}</span> : null}
                      </div>
                      <h3 className="article-card__title">{hit.title}</h3>
                      {hit.subtitle || hit.content ? (
                        <p className="article-card__subtitle">{hit.subtitle || hit.content}</p>
                      ) : null}
                    </div>
                    <span className="button-secondary">{t.openItem}</span>
                  </a>
                ))}
              </div>
            ) : (
              <div className="panel empty-state">
                <h3>{hasSearchState ? t.searchNoHitsTitle : t.searchStart}</h3>
                {hasSearchState ? <p>{t.searchNoHitsCopy}</p> : null}
              </div>
            )}
            {data.pageCount > 1 && (
              <nav className="hero-actions" aria-label={t.searchResults}>
                {data.page > 1 && <a rel="prev" className="button-ghost" href={pageHref(data.page - 1)}>{copy.prevLabel}</a>}
                <span aria-current="page">{copy.pageLabel} {data.page} / {data.pageCount}</span>
                {data.page < data.pageCount && <a rel="next" className="button-ghost" href={pageHref(data.page + 1)}>{copy.nextLabel}</a>}
              </nav>
            )}
          </section>
        </div>
      </main>

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
