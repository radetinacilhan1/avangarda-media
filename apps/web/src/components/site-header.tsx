import { BrandLockup } from "@/components/brand-lockup";
import { DesktopNavigation } from "@/components/desktop-navigation";
import type { HeaderNavItem, HeaderNavKey } from "@/components/desktop-navigation";
import { HeaderClock } from "@/components/header-clock";
import { LanguageSwitcher } from "@/components/language-switcher";
import { MobileHeaderMenu } from "@/components/mobile-header-menu";
import { MastheadSearch } from "@/components/masthead-search";
import { MapHeaderOptions } from "@/components/site-header-map-options";
import { LiveSignalStrip } from "@/components/live-signal-strip";
import { getHeaderContent, getHeaderSignal } from "@/lib/header-content";
import { SocialLinks } from "@/components/social-links";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { getAboutNavigationGroup } from "@/lib/about";
import { getGalleryLabel } from "@/lib/galleries";
import { getHumanRightsLabel, getLegalCompassLabel } from "@/lib/human-rights";
import { getInteractiveLabel } from "@/lib/interactive";
import { getFactCheckCopy } from "@/lib/fact-check-copy";
import type { Lang } from "@/lib/i18n";
import { getDictionary, withLang } from "@/lib/i18n";
import { getStoryMapLabel } from "@/lib/story-map";
import mast from "./masthead.module.css";

type SiteHeaderProps = {
  lang: Lang;
  currentPath: string;
  activeNav?: HeaderNavKey | null;
  eyebrow?: string;
  searchQuery?: string;
};

const supportLabels: Record<Lang, string> = {
  sr: "Podrži", en: "Support", tr: "Destekle", fr: "Soutenir",
  de: "Unterstützen", es: "Apoya", el: "Στήριξε", ar: "ادعمنا",
};

const tickerLabels: Record<Lang, string> = {
  sr: "Sada urednički signali",
  en: "Live editorial signals",
  tr: "Canlı editör sinyalleri",
  fr: "Signaux éditoriaux en direct",
  de: "Live-Redaktionssignale",
  es: "Señales editoriales en vivo",
  el: "Ζωντανά συντακτικά σήματα",
  ar: "إشارات تحريرية مباشرة",
};

// The strip supplies its own quotation mark. Preserve punctuation within the
// sentence, including any nested quotes and unpaired editorial marks.
function mastheadQuote(text = "") {
  const value = text.trim();
  const pairs = ["„“", "“”", "«»", "»«", '""'];
  return value.length >= 2 && pairs.includes(value[0] + value[value.length - 1])
    ? value.slice(1, -1).trim()
    : value;
}

export async function SiteHeader({ lang, currentPath, activeNav = null, eyebrow, searchQuery = "" }: SiteHeaderProps) {
  const t = getDictionary(lang);
  const mapHeader = currentPath === "/mapa";
  const { quote: editorialQuote, ticker } = currentPath === "/"
    ? await getHeaderContent(lang)
    : { ...await getHeaderSignal(lang), ticker: [] };
  const support = supportLabels[lang];
  const quote = mastheadQuote(editorialQuote);
  const aboutGroup = getAboutNavigationGroup(lang);
  const galleryLabel = getGalleryLabel(lang);
  const storyMapLabel = getStoryMapLabel(lang);
  const humanRightsLabel = getHumanRightsLabel(lang);
  const legalCompassLabel = getLegalCompassLabel(lang);
  const interactiveLabel = getInteractiveLabel(lang);
  const navItems: HeaderNavItem[] = [
    {
      key: "news",
      href: withLang("/section/front", lang),
      label: t.navNews,
      children: [
        { key: "human-rights", href: withLang("/ljudska-prava", lang), label: humanRightsLabel },
        { key: "interactive", href: withLang("/interaktivno", lang), label: interactiveLabel },
        { key: "fact-checks", href: withLang("/provera-cinjenica", lang), label: getFactCheckCopy(lang).title },
      ],
    },
    { key: "analysis", href: withLang("/section/analysis", lang), label: t.navAnalysis },
    { key: "interview", href: withLang("/section/interview", lang), label: t.navInterview },
    { key: "column", href: withLang("/section/column", lang), label: t.navColumn },
    {
      key: "archive",
      href: withLang("/archive", lang),
      label: t.navArchive,
      children: [
        { key: "archive-index", href: withLang("/archive", lang), label: t.navArchive },
        { key: "galleries", href: withLang("/galerije", lang), label: galleryLabel },
        { key: "story-map", href: withLang("/mapa", lang), label: storyMapLabel },
        { key: "legal-compass", href: withLang("/pravni-kompas", lang), label: legalCompassLabel },
      ],
    },
    { key: "about", href: aboutGroup.href, label: aboutGroup.label, children: aboutGroup.children }
  ];

  const utility = (
    <div className={mast.strip}>
      {quote && <p className={mast.quote}><span aria-hidden="true">“</span><bdi>{quote}</bdi></p>}
      <div className={mast.time}><HeaderClock lang={lang} /></div>
      <LanguageSwitcher currentPath={currentPath} activeLang={lang} />
      <ThemeSwitcher lang={lang} masthead />
      <a href={withLang("/podrzi", lang)} className={mast.support}>
        {support}
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 19 19 5M5 5h14v14" />
        </svg>
      </a>
    </div>
  );

  return (
    <>
      <header className={`site-header site-header--${lang} ${mast.header}${mapHeader ? " " + mast.mapHeader : ""}`}>
        <div className={`site-header__inner ${mast.inner}`}>
          <BrandLockup href={withLang("/", lang)} eyebrow={eyebrow || t.brandEyebrow} />

          <MobileHeaderMenu
            lang={lang}
            items={navItems}
            currentPath={currentPath}
            activeLang={lang}
            activeNav={activeNav}
            searchPlaceholder={t.searchPlaceholder}
            searchLabel={t.navSearch}
            searchQuery={searchQuery}
            clock={<HeaderClock lang={lang} />}
            socialLinks={<SocialLinks lang={lang} />}
            desktopUtility={mapHeader ? <MapHeaderOptions lang={lang}>{utility}</MapHeaderOptions> : utility}
          />

          <div className={`site-header__bottomline ${mast.bottomline}`}>
            <DesktopNavigation items={navItems} activeNav={activeNav} lang={lang} currentPath={currentPath} />
            <MastheadSearch lang={lang} label={t.navSearch} placeholder={t.searchPlaceholder} query={searchQuery} />
          </div>
        </div>
      </header>
      {ticker.length > 0 && (
        <div className={`page-shell ${mast.ticker}`}>
          <LiveSignalStrip lang={lang} label={t.tickerNow} items={ticker} ariaLabel={tickerLabels[lang]} />
        </div>
      )}
    </>
  );
}
