"use client";

import type { Lang } from "@/lib/i18n";
import { createPower } from "@/lib/simulation-power";
import { SimulationPlayer } from "./simulation-player";

export function PowerGame({ lang }: { lang: Lang }) {
  return <SimulationPlayer id="moc" lang={lang} create={createPower} />;
}
