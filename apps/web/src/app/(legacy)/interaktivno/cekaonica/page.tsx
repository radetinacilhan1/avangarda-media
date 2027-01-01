import type { Metadata } from "next";

import { WaitingRoomGame } from "@/components/waiting-room-game";
import { resolveLang } from "@/lib/i18n";
import { buildSeoMetadata } from "@/lib/seo";
import { getWaitingRoomCopy } from "@/lib/waiting-room-interactive";

type SearchParamValue = string | string[] | undefined;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getWaitingRoomCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno/cekaonica",
    title: `${copy.gameTitle} | Avangarda`,
    description: copy.seoDescription,
  });
}

export default function WaitingRoomGamePage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  return <WaitingRoomGame lang={resolveLang(searchParams.lang)} />;
}
