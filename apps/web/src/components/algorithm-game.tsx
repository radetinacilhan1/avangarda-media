"use client";

import type { Lang } from "@/lib/i18n";
import { createAlgorithm } from "@/lib/simulation-algorithm";
import { SimulationPlayer } from "./simulation-player";

export function AlgorithmGame({ lang }: { lang: Lang }) {
  return <SimulationPlayer id="algoritam" lang={lang} create={createAlgorithm} />;
}
