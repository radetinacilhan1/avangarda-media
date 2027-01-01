import type { Metadata } from "next";

import { NeutralManGame } from "@/components/neutral-man-game";
import { resolveLang } from "@/lib/i18n";
import { getNeutralManCopy } from "@/lib/neutral-man-interactive-copy";
import { buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getNeutralManCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno/neutralni-covek",
    title: `${copy.gameTitle} | Avangarda`,
    description: copy.seoDescription,
  });
}

export default function NeutralManGamePage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  return <NeutralManGame lang={resolveLang(searchParams.lang)} />;
}
