"use client";

import { useEffect, useId, useRef, useState } from "react";

import { getLanguageDisplayCode } from "@/components/language-icon";
import { getLanguageMeta, languages, resolveLang, withLangPrefix } from "@/lib/i18n";
import mast from "./masthead.module.css";

type LanguageSwitcherProps = {
  currentPath: string;
  activeLang?: string;
};

const menuCopyByLang = {
  sr: {
    trigger: "Meni jezika",
    options: "Opcije jezika",
  },
  en: {
    trigger: "Language menu",
    options: "Language options",
  },
  tr: {
    trigger: "Dil menusu",
    options: "Dil secenekleri",
  },
  fr: {
    trigger: "Menu langue",
    options: "Options de langue",
  },
  de: {
    trigger: "Sprachmenu",
    options: "Sprachoptionen",
  },
  es: {
    trigger: "Menú de idioma",
    options: "Opciones de idioma",
  },
  el: {
    trigger: "Μενού γλώσσας",
    options: "Επιλογές γλώσσας",
  },
  ar: {
    trigger: "قائمة اللغة",
    options: "خيارات اللغة",
  },
} as const;

export function LanguageSwitcher({ currentPath, activeLang = "sr" }: LanguageSwitcherProps) {
  const [open, setOpen] = useState(false);
  const [menuPath, setMenuPath] = useState(currentPath);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const resolvedLang = resolveLang(activeLang);
  const active = getLanguageMeta(resolvedLang);
  const menuCopy = menuCopyByLang[resolvedLang];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <div className={mast.drop} ref={rootRef}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
      <button
        type="button"
        className={mast.trigger}
        ref={triggerRef}
        aria-label={`${menuCopy.trigger}: ${active.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          // Server routes may only pass a pathname. Keep search filters and
          // in-page anchors when switching languages from an inner page.
          const { pathname, search, hash } = window.location;
          setMenuPath(pathname + search + hash);
          setOpen(current => !current);
        }}
      >
        <span>{getLanguageDisplayCode(active.code)}</span>
        <svg className={mast.caret} viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {open ? (
        <div className={mast.menu} id={panelId} role="menu" aria-label={menuCopy.options}>
          {languages.map((language) => (
            <a
              key={language.code}
              href={withLangPrefix(menuPath, language.code)}
              hrefLang={language.code}
              lang={language.code}
              aria-current={language.code === resolvedLang ? "page" : undefined}
              className={mast.option}
              role="menuitem"
              title={language.label}
              aria-label={language.label}
              onClick={() => setOpen(false)}
            >
              {language.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
