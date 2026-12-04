import type { Metadata } from "next";

import { AboutTeamCarousel } from "@/components/about-team-carousel";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { fetchAboutPageData, getPeopleChrome } from "@/lib/about";
import { getDictionary, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const about = await fetchAboutPageData(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/o-nama",
    title: buildPageTitle(about.label),
    description: about.intro,
  });
}

export default async function ONamaPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const about = await fetchAboutPageData(lang);
  const peopleChrome = getPeopleChrome(lang);
  const legalCopyByLang = {
    sr: ["Pravni i izdavački podaci Avangarde.", "Pogledaj podatke"],
    en: ["Avangarda’s legal and publisher information.", "View details"],
    tr: ["Avangarda’nın hukuki ve yayıncı bilgileri.", "Bilgileri görüntüle"],
    fr: ["Informations juridiques et éditoriales d’Avangarda.", "Voir les informations"],
    de: ["Rechtliche Angaben und Herausgeberinformationen zu Avangarda.", "Angaben ansehen"],
    es: ["Información legal y editorial de Avangarda.", "Ver los datos"],
    el: ["Νομικά και εκδοτικά στοιχεία της Avangarda.", "Δείτε τα στοιχεία"],
    ar: ["المعلومات القانونية وبيانات ناشر أفانغاردا.", "عرض البيانات"]
  } as const;

  return (
    <>
      <SiteHeader lang={lang} currentPath="/o-nama" activeNav="about" />

      <main className="site-main">
        <div className="page-shell">
          <section className="panel subpage-hero about-hero reader-page-intro">
            <h1 className="subpage-hero__title">{about.title}</h1>
            <p className="subpage-hero__copy">{about.intro}</p>
          </section>

          <section id="ko-smo-mi" className="section-block about-anchor-section">
            <div className="section-header">
              <div>
                <h2 className="section-title">{about.whoWeAreTitle}</h2>
              </div>
            </div>

            <article className="panel info-card about-story-card">
              <p>{about.whoWeAreText}</p>
            </article>
          </section>

          <section id="urednicki-princip" className="section-block about-anchor-section">
            <div className="section-header">
              <div>
                <h2 className="section-title">{about.editorialPrincipleTitle}</h2>
              </div>
            </div>

            <div className="about-directions-grid">
              {about.directions.map((direction) => (
                <a
                  key={direction.slug}
                  href={withLang(direction.href, lang)}
                  className="panel about-direction-card"
                >
                  <h3>{direction.title}</h3>
                  <p>{direction.description}</p>
                </a>
              ))}
            </div>
          </section>

          <section id="ljudi" className="section-block about-anchor-section">
            <div className="section-header">
              <div>
                <h2 className="section-title">{about.peopleSectionTitle}</h2>
              </div>
            </div>

            <AboutTeamCarousel
              lang={lang}
              members={about.people}
              portfolioLabel={about.portfolioCtaLabel}
              previousLabel={peopleChrome.previous}
              nextLabel={peopleChrome.next}
            />
          </section>

          <section className="panel about-legal-link">
            <h3>{about.impressumLinkLabel}</h3>
            <p>{legalCopyByLang[lang][0]}</p>
            <a className="button-secondary" href={withLang("/impresum", lang)}>
              {legalCopyByLang[lang][1]}
            </a>
          </section>
        </div>
      </main>

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
