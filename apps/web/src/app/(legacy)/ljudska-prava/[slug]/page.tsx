import type { Metadata } from "next";

import { OpenLeaf } from "@/components/open-leaf";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDictionary, resolveLang } from "@/lib/i18n";
import {
  fetchHumanRightBySlug,
  getHumanRightsCopy,
  getHumanRightsSeo,
} from "@/lib/human-rights";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, SearchParamValue>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const copy = getHumanRightsCopy(lang);
  const item = await fetchHumanRightBySlug(lang, params.slug);
  const seo = getHumanRightsSeo(lang);

  return buildSeoMetadata({
    lang,
    pathname: `/ljudska-prava/${params.slug}`,
    availableLanguages: item?.availableLanguages,
    noIndex: !item,
    canonicalLang: item?.availableLanguages?.includes(lang) === false ? "sr" : lang,
    title: item?.seoTitle || buildPageTitle(item?.title || copy.humanRightsLabel),
    description: item?.seoDescription || item?.shortDescription || seo.description,
  });
}

export default async function HumanRightDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, SearchParamValue>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getHumanRightsCopy(lang);
  const item = await fetchHumanRightBySlug(lang, params.slug);

  return (
    <>
      <SiteHeader lang={lang} currentPath={`/ljudska-prava/${params.slug}`} activeNav="news" />

      {item ? <OpenLeaf lang={lang} item={item}/> : (
        <main className="site-main">
          <div className="page-shell page-shell--resource-hub">
            <section className="panel empty-state resource-hub__empty">
              <h3>{copy.notFoundTitle}</h3>
              <p>{copy.notFoundCopy}</p>
            </section>
          </div>
        </main>
      )}

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
