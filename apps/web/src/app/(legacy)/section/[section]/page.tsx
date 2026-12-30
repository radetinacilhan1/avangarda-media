import { AnalysisNewspaper } from "@/components/analysis-newspaper";
import { FrontFirstRow } from "@/components/front-first-row";
import { InterviewCinema } from "@/components/interview-cinema";
import { ColumnSignature } from "@/components/column-signature";
import { sectionStories } from "@/lib/section-stories";
import type { Metadata } from "next";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SignalBlock } from "@/components/signal-block";
import { getDictionary, getSectionLabel, resolveLang, withLang } from "@/lib/i18n";
import { buildPageTitle, buildSeoMetadata, getSeoDescription } from "@/lib/seo";
import { getHeaderSectionNavKey, getSectionHref, isPrimarySectionSlug, normalizeSectionSlug } from "@/lib/sections";
import { fetchAnalysisSignals } from "@/lib/signals";
import { notFound, redirect } from "next/navigation";

export function generateMetadata({
  params,
  searchParams
}: {
  params: { section: string };
  searchParams: Record<string, string | string[] | undefined>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const section = normalizeSectionSlug(params.section);
  if (!isPrimarySectionSlug(section)) notFound();

  return buildSeoMetadata({
    lang,
    pathname: getSectionHref(section),
    title: buildPageTitle(getSectionLabel(section, lang)),
    description: getSeoDescription(lang)
  });
}

export default async function SectionPage({
  params,
  searchParams
}: {
  params: { section: string };
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const requestedSection = params.section;
  const section = normalizeSectionSlug(requestedSection);
  if (!isPrimarySectionSlug(section)) notFound();

  if (requestedSection !== section && isPrimarySectionSlug(section)) {
    redirect(withLang(getSectionHref(section), lang));
  }

  const header = (
    <SiteHeader lang={lang} currentPath={getSectionHref(section)}
      activeNav={getHeaderSectionNavKey(section)} eyebrow={t.sectionLabel} />
  );
  if (section === "interview" || section === "column") {
    const stories = await sectionStories(section, lang);
    const Showcase = section === "interview" ? InterviewCinema : ColumnSignature;
    return <>
      {header}
      <main><Showcase lang={lang} title={getSectionLabel(section, lang)} stories={stories} /></main>
      <SiteFooter lang={lang} t={t} />
    </>;
  }

  if (section === "front") {
    return <>
      {header}
      <main><FrontFirstRow lang={lang} /></main>
      <SiteFooter lang={lang} t={t} />
    </>;
  }

  const [stories, signals] = await Promise.all([
    sectionStories("analysis", lang),
    fetchAnalysisSignals(lang)
  ]);
  return <>
    {header}
    <main>
      <AnalysisNewspaper stories={stories} lang={lang} figures={signals.length ?
        <SignalBlock lang={lang} title={t.homepageSignalTitle} signals={signals} variant="section" /> : null} />
    </main>
    <SiteFooter lang={lang} t={t} />
  </>;
}
