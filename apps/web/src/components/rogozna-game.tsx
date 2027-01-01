"use client";

import type { Lang } from "@/lib/i18n";
import { createRogozna } from "@/lib/simulation-rogozna";
import { SimulationPlayer } from "./simulation-player";

export function RogoznaGame({ lang }: { lang: Lang }) {
  return <SimulationPlayer id="rogozna" lang={lang} create={createRogozna} />;
}
