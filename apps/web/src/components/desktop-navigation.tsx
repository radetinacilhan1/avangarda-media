"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { withLangPrefix, type Lang } from "@/lib/i18n";
import mast from "./masthead.module.css";

export type HeaderNavKey = "news" | "analysis" | "interview" | "column" | "archive" | "about";
export type HeaderNavItem = {
  key: HeaderNavKey;
  href: string;
  label: string;
  children?: Array<{ key: string; href: string; label: string }>;
};

const copy: Record<Lang, { navigation: string; open: string; close: string }> = {
  sr: { navigation: "Glavna navigacija", open: "Otvori meni", close: "Zatvori meni" },
  en: { navigation: "Main navigation", open: "Open menu", close: "Close menu" },
  tr: { navigation: "Ana gezinme", open: "Menüyü aç", close: "Menüyü kapat" },
  fr: { navigation: "Navigation principale", open: "Ouvrir le menu", close: "Fermer le menu" },
  de: { navigation: "Hauptnavigation", open: "Menü öffnen", close: "Menü schließen" },
  es: { navigation: "Navegación principal", open: "Abrir menú", close: "Cerrar menú" },
  el: { navigation: "Κύρια πλοήγηση", open: "Άνοιγμα μενού", close: "Κλείσιμο μενού" },
  ar: { navigation: "التنقل الرئيسي", open: "فتح القائمة", close: "إغلاق القائمة" },
};

export function DesktopNavigation({ items, activeNav, lang, currentPath }: {
  items: HeaderNavItem[];
  activeNav: HeaderNavKey | null;
  lang: Lang;
  currentPath: string;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  const id = useId();
  const labels = copy[lang];
  const path = withLangPrefix(currentPath.split(/[?#]/)[0], lang);
  // Articles highlight their section, but only an exact destination is the current page.
  const activeKey = activeNav ?? (path === `/${lang}` ? "news"
    : items.find(item => item.href === path || item.children?.some(child => child.href === path))?.key);

  useEffect(() => {
    if (!openKey) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenKey(null);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [openKey]);

  const focusChild = (key: string, last = false) => {
    requestAnimationFrame(() => {
      const group = rootRef.current?.querySelector<HTMLElement>(`[data-nav-key="${key}"]`);
      const links = group?.querySelectorAll<HTMLAnchorElement>("[data-nav-child]");
      links?.[last ? links.length - 1 : 0]?.focus();
    });
  };

  const handleKey = (event: KeyboardEvent<HTMLDivElement>, item: HeaderNavItem) => {
    if (!item.children?.length) return;
    const target = event.target as HTMLElement;
    if (event.key === "Escape" && openKey === item.key) {
      event.preventDefault();
      event.stopPropagation();
      setOpenKey(null);
      event.currentTarget.querySelector<HTMLButtonElement>("[data-nav-toggle]")?.focus();
      return;
    }
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLAnchorElement>("[data-nav-child]"));
    const index = links.indexOf(target as HTMLAnchorElement);
    if (index >= 0 && ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? links.length - 1
        : (index + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links[next]?.focus();
    } else if (index < 0 && ["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      setOpenKey(item.key);
      focusChild(item.key, event.key === "ArrowUp");
    }
  };

  return (
    <nav className={mast.categories} ref={rootRef} aria-label={labels.navigation} data-desktop-nav data-lang={lang}>
      {items.map((item) => {
        const children = item.children?.length ? item.children : null;
        const expanded = openKey === item.key;
        const current = activeKey === item.key;
        return (
          <div key={item.key} className={mast.drop} data-nav-key={item.key} data-current={current || undefined} data-open={expanded || undefined}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpenKey((key) => key === item.key ? null : key);
            }}
            onKeyDown={(event) => handleKey(event, item)}>
            <div className={mast.row}>
              <a className={mast.link} href={item.href} aria-current={item.href === path ? "page" : undefined}>
                <span>{item.label}</span>
              </a>
              {children ? <button type="button" className={mast.toggle} data-nav-toggle aria-expanded={expanded}
                aria-controls={`${id}-${item.key}`} aria-label={`${expanded ? labels.close : labels.open}: ${item.label}`}
                onClick={() => setOpenKey(expanded ? null : item.key)}>
                <svg className={mast.caret} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button> : null}
            </div>
            {children ? <div className={mast.menu} id={`${id}-${item.key}`} role="group" aria-label={item.label}
              hidden={!expanded} data-nav-dropdown>
              {children.map((child) => <a key={child.key} href={child.href} className={mast.option} data-nav-child
                aria-current={child.href === path && child.href !== item.href ? "page" : undefined} onClick={() => setOpenKey(null)}>
                <span>{child.label}</span>
              </a>)}
            </div> : null}
          </div>
        );
      })}
    </nav>
  );
}
