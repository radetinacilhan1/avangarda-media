"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { getLanguageDisplayCode } from "@/components/language-icon";
import type { Lang } from "@/lib/i18n";
import mast from "./masthead.module.css";

const labels: Record<Lang, string> = {
  sr: "Jezik, tema i podrška", en: "Language, theme and support",
  de: "Sprache, Design und Unterstützung", tr: "Dil, tema ve destek",
  fr: "Langue, thème et soutien", es: "Idioma, tema y apoyo",
  el: "Γλώσσα, θέμα και υποστήριξη", ar: "اللغة والمظهر والدعم",
};

// Reuse the normal masthead controls without a second row above the map.
export function MapHeaderOptions({ lang, children }: { lang: Lang; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const mobile = matchMedia("(max-width: 768px)");
    const close = () => setOpen(false);
    const outside = (event: Event) => {
      if (!container.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    mobile.addEventListener("change", close);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      mobile.removeEventListener("change", close);
    };
  }, [open]);

  return (
    <div ref={container} className={mast.mapOptions} onKeyDown={event => {
      if (event.key !== "Escape" || !open) return;
      // Let an active language or theme menu handle its own Escape first.
      if (container.current?.querySelector('[aria-haspopup="menu"][aria-expanded="true"]')) return;
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
    }}>
      <button ref={trigger} type="button" className={mast.mapTrigger} data-map-options
        title={labels[lang]} aria-label={labels[lang]} aria-expanded={open}
        aria-controls={id} onClick={() => setOpen(value => !value)}>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/>
          <path d="M2 12h20"/>
        </svg>
        <bdi>{getLanguageDisplayCode(lang)}</bdi>
        <svg className={mast.caret} viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>
      <div id={id} className={`${mast.menu} ${mast.mapMenu}`} hidden={!open}>
        {open && children}
      </div>
    </div>
  );
}
