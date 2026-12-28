import styles from "@/components/legal-catalogue.module.css";
import { LegalCatalogue } from "@/components/legal-catalogue";
import { buildLegalCatalogue, readLegalCatalogueState } from "@/lib/legal-catalogue";
import { getLegalCatalogueCopy, getLegalCatalogueLabels } from "@/lib/legal-catalogue-copy";
import type { Metadata } from "next";

import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDictionary, resolveLang, withLang } from "@/lib/i18n";
import {
  fetchHumanRightsCatalog,
  fetchLegalResources,
  getHumanRightsCopy,
  getLegalCompassSeo,
} from "@/lib/human-rights";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const seo = getLegalCompassSeo(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/pravni-kompas",
    title: buildPageTitle(seo.title.replace(" | Avangarda", "")),
    description: seo.description,
  });
}

export default async function LegalCompassPage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getHumanRightsCopy(lang);
  const documents = {
    sr:"Svi dokumenti", en:"All documents", tr:"Tüm belgeler", de:"Alle Dokumente", fr:"Tous les documents",
    es:"Todos los documentos", el:"Όλα τα έγγραφα", ar:"كل الوثائق"
  }[lang];

  const [resources, rights] = await Promise.all([
    fetchLegalResources(lang),
    fetchHumanRightsCatalog(lang),
  ]);

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first) params.set(key, first);
  }
  const catalogue = buildLegalCatalogue(resources, lang, readLegalCatalogueState(params), getLegalCatalogueLabels(lang));
  const catalogueUiCopy = {
    searchResourcesLabel: copy.searchResourcesLabel, searchResourcesPlaceholder: copy.searchResourcesPlaceholder,
    resourceTypeLabel: copy.resourceTypeLabel, legalAreaLabel: copy.legalAreaLabel, frameworkLabel: copy.frameworkLabel,
    connectedRightsLabel: copy.connectedRightsLabel, allTypesLabel: copy.allTypesLabel, allAreasLabel: copy.allAreasLabel,
    allFrameworksLabel: copy.allFrameworksLabel, allRightsLabel: copy.allRightsLabel, clearFiltersLabel: copy.clearFiltersLabel,
    openResourceLabel: copy.openResourceLabel, noResultsTitle: copy.noResultsTitle, noResultsCopy: copy.noResultsCopy,
  };

  return (
    <>
      <SiteHeader lang={lang} currentPath="/pravni-kompas" activeNav="archive" />

      <main className={styles.library}>
        <div className="page-shell">
          <header className={styles.intro}>
            <div>
              <div className={styles.kicker}>Avangarda / {{
                sr:"Biblioteka", en:"Library", fr:"Bibliothèque", de:"Bibliothek", tr:"Kütüphane",
                es:"Biblioteca", el:"Βιβλιοθήκη", ar:"المكتبة"
              }[lang]} <span>{catalogue.facets.type.map(option=>option.label).join(" · ")}</span></div>
              <h1><span>{copy.legalCompassLabel}.</span></h1>
              <p className={styles.hidden}>{copy.legalCompassSectionCopy}</p>
            </div>
            <svg viewBox="0 0 240 240" aria-hidden="true" className={styles.compass}>
              <g stroke="currentColor" strokeWidth="0.9" fill="none">
                <circle cx="120" cy="120" r="90"/>
                <path d="M0 120H240M120 0V240"/>
                {Array.from({length:72},(_,i)=><path key={i} strokeWidth={i%6 ? 1 : 1.7}
                  transform={`rotate(${i*5} 120 120)`} d={i%6 ? "M120 7V14" : "M120 7V22"}/>)}
              </g>
              <g transform="rotate(31 120 120)">
                <g className={styles.needle} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <path fill="currentColor" d="M104 120 120 215 136 120Z"/>
                  <path fill="#ffd02b" d="M104 120 120 25 136 120Z"/>
                  <circle cx="120" cy="120" r="8.5" fill="var(--paper)"/>
                </g>
              </g>
            </svg>
            <nav>
              <a href="#documents">{documents} <span>{resources.length}</span> ﹀</a>
              <a href="#rights">{copy.rightsCatalogTitle} <span>{rights.length}</span> ﹀</a>
            </nav>
          </header>
          <LegalCatalogue lang={lang} initial={catalogue} copy={catalogueUiCopy} catalogueCopy={getLegalCatalogueCopy(lang)}
            documents={documents} disclaimer={copy.disclaimer} notice={copy.disclaimerCompact}/>
          <section id="rights" className={styles.rights}>
            <div className="section-header">
              <div>
                <span className="eyebrow">{copy.humanRightsLabel}</span>
                <h2 className="section-title">{copy.rightsCatalogTitle}</h2>
                <p className="section-copy">{copy.rightsCatalogCopy}</p>
              </div>
              <a href={withLang("/ljudska-prava", lang)} className="button-secondary">
                {copy.openSectionLabel}
              </a>
            </div>

            {rights.length ? (
              <div className="resource-hub__rights-grid">
                {rights.slice(0, 6).map((entry) => (
                  <a
                    key={entry.slug}
                    href={withLang(`/ljudska-prava/${entry.slug}`, lang)}
                    className="panel resource-hub__right-card"
                  >
                    <div>
                      <span className="resource-hub__card-kicker">{copy.humanRightsLabel}</span>
                      <h3 className="resource-hub__card-title">{entry.title}</h3>
                      {entry.shortDescription ? <p className="resource-hub__card-copy">{entry.shortDescription}</p> : null}
                    </div>
                    <span className="button-secondary">{copy.openRightLabel}</span>
                  </a>
                ))}
              </div>
            ) : (
              <div className="panel empty-state resource-hub__empty">
                <h3>{copy.noRightsTitle}</h3>
                <p>{copy.noRightsCopy}</p>
              </div>
            )}
          </section>
        </div>
      </main>

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
