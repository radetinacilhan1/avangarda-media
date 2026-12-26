"use client";

import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";
import mast from "./masthead.module.css";

const labels: Record<Lang, [string, string, string]> = {
  sr: ["Lokalno vreme", "Beograd", "Rijad"],
  en: ["Local time", "Belgrade", "Riyadh"],
  tr: ["Yerel saat", "Belgrad", "Riyad"],
  fr: ["Heure locale", "Belgrade", "Riyad"],
  de: ["Ortszeit", "Belgrad", "Riad"],
  es: ["Hora local", "Belgrado", "Riad"],
  el: ["Τοπική ώρα", "Βελιγράδι", "Ριάντ"],
  ar: ["الوقت المحلي", "بلغراد", "الرياض"],
};

export function HeaderClock({ lang }: { lang: Lang }) {
  // Keep the cached server render and the first client render identical.
  const [{ time, zone }, setClock] = useState({ time: "--:--", zone: "" });
  const [local, belgrade, riyadh] = labels[lang];
  const label = zone === "Europe/Belgrade" ? belgrade : zone === "Asia/Riyadh" ? riyadh : local;

  useEffect(() => {
    let timer: number;
    const sync = () => {
      window.clearTimeout(timer);
      if (document.hidden) return;

      // A new formatter picks up changes to the device's time zone, even
      // when the page was left open during travel or restored from history.
      const formatter = new Intl.DateTimeFormat(lang, {
        hour: "2-digit", minute: "2-digit", hourCycle: "h23",
      });
      const now = Date.now();
      setClock({ time: formatter.format(now), zone: formatter.resolvedOptions().timeZone });
      timer = window.setTimeout(sync, 60_000 - now % 60_000);
    };

    sync();
    window.addEventListener("pageshow", sync);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", sync);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [lang]);

  return (
    <div className="header-clock" role="timer" title={zone ? local + " · " + zone : local}>
      <span className={mast.clockZone}>{label}</span>
      <span className="header-clock__value" dir="ltr">{time}</span>
    </div>
  );
}
