import type { Metadata } from "next";

import { FactCheckSubmissionForm } from "@/components/fact-check-submission-form";
import { DocumentIcon, FactCheckList, RatingSign } from "@/components/fact-check-list";
import styles from "@/components/fact-check-desk.module.css";
import { SectionTitle } from "@/components/section-title";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { factCheckGuide, factCheckRatings, getFactCheckCopy } from "@/lib/fact-check-copy";
import { fetchFactChecks } from "@/lib/fact-checks";
import { resolveLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";

type Props = { searchParams?: { lang?: string | string[] } };

export function generateMetadata({ searchParams }: Props): Metadata {
  const lang = resolveLang(searchParams?.lang);
  const copy = getFactCheckCopy(lang);
  return buildSeoMetadata({ lang, pathname: "/provera-cinjenica", title: buildPageTitle(copy.title), description: copy.intro });
}

function Lens() {
  return <div className={styles.lens} dir="ltr" aria-hidden="true">
    <div className={styles.paper}><b>AVANGARDA</b><div /><div /></div>
    <div className={styles.loupe}><span>?</span></div>
    <div className={styles.cross}>+</div>
  </div>;
}

function Down({ size }: { size: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
    <path d="m5 9 7 7 7-7" />
  </svg>;
}

export default async function FactCheckListPage({ searchParams }: Props) {
  const lang = resolveLang(searchParams?.lang);
  const copy = getFactCheckCopy(lang);
  const guide = factCheckGuide[lang];
  const { checks, available } = await fetchFactChecks(lang);
  return <>
    <SiteHeader lang={lang} currentPath="/provera-cinjenica" activeNav="news" />
    <main className={styles.page} data-fact-check="">
      <div className={styles.inner}>
        <div className={styles.heading} id="fact-check-title">
          <SectionTitle title={copy.title} />
          <a className={styles.link} href="#submit-claim">{copy.submitTitle}<Down size={16} /></a>
        </div>
        <div className={styles.lead}>
          <div>
            <h2>{guide.question}</h2>
            <p>{copy.intro}</p>
            <div className={styles.actions}>
              <a className={styles.primary} href="#submit-claim">{copy.submitTitle}<Down size={20} /></a>
              <a className={styles.link} href="#method">{copy.methodTitle}</a>
            </div>
          </div>
          <Lens />
        </div>
        <div className={styles.columns}>
          <section className={styles.method} id="method" tabIndex={-1} aria-labelledby="fact-method-title">
            <span className={styles.label}>Avangarda</span>
            <h2 id="fact-method-title">{copy.methodTitle}</h2>
            <p>{copy.method}</p>
            <div id="ratings" className={styles.ratings}>
              <h3 className={styles.label}>{copy.ratingsTitle}</h3>
              {factCheckRatings.map(rating => <details key={rating} name="fact-rating" open={rating === "true"}>
                <summary data-rating={rating}>
                  <RatingSign rating={rating} />
                  <strong>{copy.ratings[rating]}</strong>
                </summary>
                <p>{guide.reasons[rating]}</p>
              </details>)}
            </div>
          </section>
          <section id="submit-claim" className={styles.report} tabIndex={-1} aria-labelledby="fact-submit-title">
            <span className={styles.label}>{copy.submitTitle}</span>
            <h2 id="fact-submit-title">{guide.question}</h2>
            <p className={styles.private}><DocumentIcon size={16} />{copy.submitIntro}</p>
            <FactCheckSubmissionForm lang={lang} />
          </section>
        </div>
        <FactCheckList checks={checks} available={available} lang={lang} />
      </div>
    </main>
    <SiteFooter lang={lang} />
  </>;
}
