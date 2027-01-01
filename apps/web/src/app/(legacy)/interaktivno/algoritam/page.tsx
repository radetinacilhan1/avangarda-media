import type { Metadata } from "next";

import { AlgorithmGame } from "@/components/algorithm-game";
import { getAlgorithmCopy } from "@/lib/algorithm-interactive-copy";
import { resolveLang } from "@/lib/i18n";
import { buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getAlgorithmCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno/algoritam",
    title: `${copy.gameTitle} | Avangarda`,
    description: copy.seoDescription,
  });
}

export default function AlgorithmGamePage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  return <AlgorithmGame lang={resolveLang(searchParams.lang)} />;
}
