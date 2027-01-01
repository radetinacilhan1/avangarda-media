"use client";

import type { Lang } from "@/lib/i18n";
import { createWaiting } from "@/lib/simulation-waiting";
import { SimulationPlayer } from "./simulation-player";

export function WaitingRoomGame({ lang }: { lang: Lang }) {
  return <SimulationPlayer id="cekaonica" lang={lang} create={createWaiting} />;
}
