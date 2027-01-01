"use client";

import type { Lang } from "@/lib/i18n";
import { createNeutral } from "@/lib/simulation-neutral";
import { SimulationPlayer } from "./simulation-player";

export function NeutralManGame({ lang }: { lang: Lang }) {
  return <SimulationPlayer id="neutralni-covek" lang={lang} create={createNeutral} />;
}
