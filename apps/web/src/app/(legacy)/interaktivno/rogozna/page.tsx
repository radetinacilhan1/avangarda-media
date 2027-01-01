import type { Metadata } from "next";

import { RogoznaGame } from "@/components/rogozna-game";
import { resolveLang } from "@/lib/i18n";
import { getRogoznaCopy } from "@/lib/rogozna-interactive";
import { buildSeoMetadata } from "@/lib/seo";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getRogoznaCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno/rogozna",
    title: `${copy.gameTitle} | Avangarda`,
    description: copy.seoDescription,
  });
}

export default function RogoznaGamePage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  return <RogoznaGame lang={resolveLang(searchParams.lang)} />;
}
