import type { Metadata } from "next";

import { PowerGame } from "@/components/power-game";
import { resolveLang } from "@/lib/i18n";
import { getInteractiveCopy } from "@/lib/interactive";
import { buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getInteractiveCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno/moc",
    title: `${copy.gameTitle} | Avangarda`,
    description: copy.seoDescription,
  });
}

export default function PowerGamePage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  return <PowerGame lang={resolveLang(searchParams.lang)} />;
}
