import { fetchTeamMembers } from "@/lib/about";
import { getArchiveCopy } from "@/lib/archive-copy";
import { fetchArchiveArticles } from "@/lib/archive-source";
import { getAuthorNames, localizeTopic } from "@/lib/content";
import { fetchDocumentaryArchive, getDocumentaryUiCopy } from "@/lib/documentaries";
import { filterPublishedArticles, type PublishedArticle } from "@/lib/editorial";
import { getFactCheckCopy } from "@/lib/fact-check-copy";
import { fetchFactChecks } from "@/lib/fact-checks";
import { fetchGalleryArchive, getGalleryHref, getGalleryLabel } from "@/lib/galleries";
import { fetchHumanRightsCatalog, fetchLegalResources, getHumanRightsCopy } from "@/lib/human-rights";
import { getInteractiveCopy, getPowerSearchKeywords } from "@/lib/interactive";
import { getSectionLabel, type Lang, withLang } from "@/lib/i18n";
import { getAlgorithmCopy, getAlgorithmSearchKeywords } from "@/lib/algorithm-interactive-copy";
import { getRogoznaCopy, getRogoznaSearchKeywords } from "@/lib/rogozna-interactive";
import { getNeutralManCopy, getNeutralManSearchKeywords } from "@/lib/neutral-man-interactive-copy";
import { SEARCH_QUERY_MAX_LENGTH, sanitizeSectionInput, sanitizeTextInput, sanitizeYearInput } from "@/lib/security";
import { normalizeSectionSlug } from "@/lib/sections";
import { unwrapStrapiCollection } from "@/lib/strapi";
import { buildStoryMapData, getStoryMapLabel, getStoryMapLocationLink } from "@/lib/story-map";
import { getWaitingRoomCopy, getWaitingRoomSearchKeywords } from "@/lib/waiting-room-interactive";

export type SearchHit = {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  content?: string;
  slug: string;
  href: string;
  external?: boolean;
  typeLabel: string;
  contextLabel?: string;
  section?: string;
  publishedAt?: string;
  editorialDate?: string;
  authors?: string[];
};

type SearchArgs = {
  page?: number;
  q?: string;
  section?: string;
  year?: string;
  lang: Lang;
};

type SearchType =
  | "article"
  | "person"
  | "humanRight"
  | "legalResource"
  | "gallery"
  | "documentary"
  | "location"
  | "interactive";

const SEARCH_RESULT_LIMIT = 24;

function resultsPage(hits: SearchHit[], requested: number) {
  const total = hits.length;
  const pageCount = Math.max(1, Math.ceil(total / SEARCH_RESULT_LIMIT));
  const page = Number.isSafeInteger(requested) && requested >= 1 ? Math.min(requested, pageCount) : 1;
  const start = (page - 1) * SEARCH_RESULT_LIMIT;
  return { hits: hits.slice(start, start + SEARCH_RESULT_LIMIT), total, page, pageCount };
}

const searchTypeLabels: Record<Lang, Record<SearchType, string>> = {
  sr: {
    article: "Članak",
    person: "Autor",
    humanRight: "Pravo",
    legalResource: "Pravni kompas",
    gallery: "Galerija",
    documentary: "Dokumentarac",
    location: "Lokacija",
    interactive: "Interaktivno",
  },
  en: {
    article: "Article",
    person: "Author",
    humanRight: "Right",
    legalResource: "Legal compass",
    gallery: "Gallery",
    documentary: "Documentary",
    location: "Location",
    interactive: "Interactive",
  },
  tr: {
    article: "Yazi",
    person: "Yazar",
    humanRight: "Hak",
    legalResource: "Hukuk pusulasi",
    gallery: "Galeri",
    documentary: "Belgesel",
    location: "Konum",
    interactive: "Etkileşimli",
  },
  fr: {
    article: "Article",
    person: "Auteur",
    humanRight: "Droit",
    legalResource: "Boussole juridique",
    gallery: "Galerie",
    documentary: "Documentaire",
    location: "Lieu",
    interactive: "Interactif",
  },
  de: {
    article: "Artikel",
    person: "Autor",
    humanRight: "Recht",
    legalResource: "Rechtskompass",
    gallery: "Galerie",
    documentary: "Dokumentarfilm",
    location: "Ort",
    interactive: "Interaktiv",
  },
  es: {
    article: "Artículo",
    person: "Autor",
    humanRight: "Derecho",
    legalResource: "Brújula legal",
    gallery: "Galería",
    documentary: "Documental",
    location: "Lugar",
    interactive: "Interactivo",
  },
  el: {
    article: "Άρθρο",
    person: "Συντάκτης",
    humanRight: "Δικαίωμα",
    legalResource: "Νομική πυξίδα",
    gallery: "Γκαλερί",
    documentary: "Ντοκιμαντέρ",
    location: "Τοποθεσία",
    interactive: "Διαδραστικό",
  },
  ar: {
    article: "مقال",
    person: "كاتب",
    humanRight: "حق",
    legalResource: "البوصلة القانونية",
    gallery: "معرض",
    documentary: "وثائقي",
    location: "موقع",
    interactive: "تفاعلي",
  },
};

const serbianLetters: Record<string, string> = {
  а:"a", б:"b", в:"v", г:"g", д:"d", ђ:"dj", е:"e", ж:"z", з:"z", и:"i", ј:"j", к:"k", л:"l", љ:"lj",
  м:"m", н:"n", њ:"nj", о:"o", п:"p", р:"r", с:"s", т:"t", ћ:"c", у:"u", ф:"f", х:"h", ц:"c", ч:"c", џ:"dz", ш:"s",
};

function normalizeSearchText(value: string) {
  return value
    .toLowerCase()
    .replace(/[а-яђјљњћџ]/g, letter => serbianLetters[letter] || letter)
    .normalize("NFD")
    .replace(/\p{M}|ـ/gu, "")
    .replace(/đ/g, "dj").replace(/ı/g, "i").replace(/ς/g, "σ").replace(/ß/g, "ss")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function matches(haystack: string, query: string) {
  return haystack.includes(query) || (query.includes(" ") && query.split(" ").every(word => haystack.includes(word)));
}

function includesQuery(fields: Array<string | undefined>, normalizedQuery: string) {
  if (!normalizedQuery) return true;

  const haystack = normalizeSearchText(fields.filter(Boolean).join(" "));
  return matches(haystack, normalizedQuery);
}

function scoreMatch(fields: Array<string | undefined>, normalizedQuery: string) {
  const haystack = normalizeSearchText(fields.filter(Boolean).join(" "));
  if (!normalizedQuery || !haystack) return 0;
  if (haystack === normalizedQuery) return 240;
  if (haystack.startsWith(normalizedQuery)) return 180;
  if (haystack.includes(normalizedQuery)) return 120;
  if (matches(haystack, normalizedQuery)) return 60;
  return 0;
}

function getTypeLabel(type: SearchType, lang: Lang) {
  return searchTypeLabels[lang][type];
}

function getSupportSectionKeywords(lang: Lang) {
  if (lang === "sr") {
    return {
      humanRights: ["ljudska prava", "prava", "pravo", "dostojanstvo"],
      legalCompass: ["pravni kompas", "pravo", "pravni", "zakon", "zakoni", "ustav"],
    };
  }

  return {
    humanRights: [] as string[],
    legalCompass: [] as string[],
  };
}

type Relation = { name?: string; slug?: string; active?: boolean } & Record<string, unknown>;

function articleAuthors(article: PublishedArticle) {
  // Public controllers send flat relation objects, older responses use data/attributes.
  const names = unwrapStrapiCollection<Relation>(article.authors).map(author => author.name);
  return getAuthorNames(names.length ? names : article.authors);
}

function articleMatches(article: PublishedArticle, query: string, lang: Lang) {
  const topics = unwrapStrapiCollection<Relation>(article.topics);
  const tags = unwrapStrapiCollection<Relation>(article.tags);
  const locations = unwrapStrapiCollection<Relation>(article.locations).filter(location => location.active !== false);
  return includesQuery([
    article.title, article.subtitle, article.slug, article.focus, article.style, article.section,
    article.section ? getSectionLabel(article.section, lang) : "", ...articleAuthors(article),
    ...topics.flatMap(topic => [topic.name, localizeTopic(topic, lang).name]),
    ...tags.flatMap(tag => [tag.name, tag.slug]),
    ...locations.flatMap(location => [location.name, String(location[`name_${lang}`] || "")]),
    article.content?.replace(/<[^>]+>/g, " "),
  ], query);
}

function buildArticleHits(lang: Lang, articles: PublishedArticle[]) {
  return articles.map((article) => ({
    id: `article_${article.id}`,
    type: "article" as const,
    title: article.title,
    subtitle: article.subtitle,
    content: article.content,
    slug: article.slug,
    href: withLang(`/a/${article.slug}`, lang),
    typeLabel: getTypeLabel("article", lang),
    contextLabel: article.section ? getSectionLabel(article.section, lang) : undefined,
    section: article.section,
    publishedAt: article.publishedAt,
    editorialDate: article.editorialDate,
    authors: articleAuthors(article),
  }));
}

function buildSupportSectionHits(lang: Lang, normalizedQuery: string) {
  const copy = getHumanRightsCopy(lang);
  const interactiveCopy = getInteractiveCopy(lang);
  const algorithmCopy = getAlgorithmCopy(lang);
  const rogoznaCopy = getRogoznaCopy(lang);
  const waitingRoomCopy = getWaitingRoomCopy(lang);
  const neutralManCopy = getNeutralManCopy(lang);
  const keywords = getSupportSectionKeywords(lang);
  const hits: Array<SearchHit & { score: number }> = [];

  const humanRightsScore =
    scoreMatch([copy.humanRightsLabel, copy.heroTitle, copy.heroText, copy.introText], normalizedQuery) +
    scoreMatch(keywords.humanRights, normalizedQuery) +
    17;

  if (humanRightsScore > 17) {
    hits.push({
      id: "human-rights_hub",
      type: "humanRight",
      title: copy.humanRightsLabel,
      subtitle: copy.heroTitle,
      content: copy.introText,
      slug: "ljudska-prava",
      href: withLang("/ljudska-prava", lang),
      typeLabel: copy.humanRightsLabel,
      contextLabel: copy.rightsCatalogLabel,
      score: humanRightsScore,
    });
  }

  const legalCompassScore =
    scoreMatch(
      [
        copy.legalCompassLabel,
        copy.legalCompassSectionTitle,
        copy.legalCompassSectionCopy,
        copy.searchResourcesLabel,
      ],
      normalizedQuery
    ) +
    scoreMatch(keywords.legalCompass, normalizedQuery) +
    16;

  if (legalCompassScore > 16) {
    hits.push({
      id: "legal-compass_hub",
      type: "legalResource",
      title: copy.legalCompassLabel,
      subtitle: copy.legalCompassSectionCopy,
      content: copy.searchResourcesLabel,
      slug: "pravni-kompas",
      href: withLang("/pravni-kompas", lang),
      typeLabel: copy.legalCompassLabel,
      contextLabel: copy.legalCompassSectionTitle,
      score: legalCompassScore,
    });
  }

  const interactiveScore =
    scoreMatch(
      [
        interactiveCopy.sectionLabel,
        interactiveCopy.gameTitle,
        interactiveCopy.gameSubtitle,
        interactiveCopy.typeLabel,
        interactiveCopy.seoDescription,
      ],
      normalizedQuery
    ) +
    scoreMatch(getPowerSearchKeywords(lang), normalizedQuery) +
    15;

  if (interactiveScore > 15) {
    hits.push({
      id: "interactive_power",
      type: "interactive",
      title: interactiveCopy.gameTitle,
      subtitle: interactiveCopy.gameSubtitle,
      content: interactiveCopy.seoDescription,
      slug: "moc",
      href: withLang("/interaktivno/moc", lang),
      typeLabel: getTypeLabel("interactive", lang),
      contextLabel: interactiveCopy.sectionLabel,
      score: interactiveScore,
    });
  }

  const neutralManScore =
    scoreMatch(
      [
        neutralManCopy.sectionLabel,
        neutralManCopy.gameTitle,
        neutralManCopy.gameSubtitle,
        neutralManCopy.typeLabel,
        neutralManCopy.seoDescription,
      ],
      normalizedQuery
    ) +
    scoreMatch(getNeutralManSearchKeywords(lang), normalizedQuery) +
    15;

  if (neutralManScore > 15) {
    hits.push({
      id: "interactive_neutral_man",
      type: "interactive",
      title: neutralManCopy.gameTitle,
      subtitle: neutralManCopy.gameSubtitle,
      content: neutralManCopy.seoDescription,
      slug: "neutralni-covek",
      href: withLang("/interaktivno/neutralni-covek", lang),
      typeLabel: getTypeLabel("interactive", lang),
      contextLabel: neutralManCopy.sectionLabel,
      score: neutralManScore,
    });
  }

  const rogoznaScore =
    scoreMatch(
      [
        rogoznaCopy.sectionLabel,
        rogoznaCopy.gameTitle,
        rogoznaCopy.gameSubtitle,
        rogoznaCopy.typeLabel,
        rogoznaCopy.seoDescription,
      ],
      normalizedQuery
    ) +
    scoreMatch(getRogoznaSearchKeywords(lang), normalizedQuery) +
    15;

  if (rogoznaScore > 15) {
    hits.push({
      id: "interactive_rogozna",
      type: "interactive",
      title: rogoznaCopy.gameTitle,
      subtitle: rogoznaCopy.gameSubtitle,
      content: rogoznaCopy.seoDescription,
      slug: "rogozna",
      href: withLang("/interaktivno/rogozna", lang),
      typeLabel: getTypeLabel("interactive", lang),
      contextLabel: rogoznaCopy.sectionLabel,
      score: rogoznaScore,
    });
  }

  const waitingRoomScore =
    scoreMatch(
      [
        waitingRoomCopy.sectionLabel,
        waitingRoomCopy.gameTitle,
        waitingRoomCopy.gameSubtitle,
        waitingRoomCopy.typeLabel,
        waitingRoomCopy.seoDescription,
      ],
      normalizedQuery
    ) +
    scoreMatch(getWaitingRoomSearchKeywords(lang), normalizedQuery) +
    15;

  if (waitingRoomScore > 15) {
    hits.push({
      id: "interactive_waiting_room",
      type: "interactive",
      title: waitingRoomCopy.gameTitle,
      subtitle: waitingRoomCopy.gameSubtitle,
      content: waitingRoomCopy.seoDescription,
      slug: "cekaonica",
      href: withLang("/interaktivno/cekaonica", lang),
      typeLabel: getTypeLabel("interactive", lang),
      contextLabel: waitingRoomCopy.sectionLabel,
      score: waitingRoomScore,
    });
  }

  const algorithmScore =
    scoreMatch(
      [
        algorithmCopy.gameTitle,
        algorithmCopy.gameSubtitle,
        algorithmCopy.typeLabel,
        algorithmCopy.seoDescription,
      ],
      normalizedQuery
    ) +
    scoreMatch(getAlgorithmSearchKeywords(lang), normalizedQuery) +
    15;

  if (algorithmScore > 15) {
    hits.push({
      id: "interactive_algorithm",
      type: "interactive",
      title: algorithmCopy.gameTitle,
      subtitle: algorithmCopy.gameSubtitle,
      content: algorithmCopy.seoDescription,
      slug: "algoritam",
      href: withLang("/interaktivno/algoritam", lang),
      typeLabel: getTypeLabel("interactive", lang),
      contextLabel: algorithmCopy.sectionLabel,
      score: algorithmScore,
    });
  }

  return hits;
}

export async function searchContent({ q = "", section = "", year = "", lang, page = 1 }: SearchArgs) {
  const query = sanitizeTextInput(q, SEARCH_QUERY_MAX_LENGTH);
  const normalizedQuery = normalizeSearchText(query);
  const normalizedSection = normalizeSectionSlug(sanitizeSectionInput(section));
  const normalizedYear = sanitizeYearInput(year);
  if (query && !normalizedQuery) return resultsPage([], page);
  const directArticles = await fetchArchiveArticles(lang, Boolean(query), true);

  const filtered = filterPublishedArticles(directArticles, {
    section: normalizedSection,
    year: normalizedYear,
  }).filter(article => !query || articleMatches(article, normalizedQuery, lang));

  if (!query || normalizedSection || normalizedYear) {
    return resultsPage(buildArticleHits(lang, filtered), page);
  }

  const [teamMembers, rightsCatalog, legalResources, galleries, documentaries, { checks }] = await Promise.all([
    fetchTeamMembers(lang),
    fetchHumanRightsCatalog(lang),
    fetchLegalResources(lang),
    fetchGalleryArchive(lang),
    fetchDocumentaryArchive(lang),
    fetchFactChecks(lang),
  ]);

  const storyMap = buildStoryMapData({
    articles: directArticles,
    documentaries,
    lang,
  });

  const humanRightsCopy = getHumanRightsCopy(lang);
  const documentaryCopy = getDocumentaryUiCopy(lang);
  const galleryLabel = getGalleryLabel(lang);
  const storyMapLabel = getStoryMapLabel(lang);

  const hits: Array<SearchHit & { score: number }> = [];

  hits.push(...buildSupportSectionHits(lang, normalizedQuery));

  const topics = new Map<string, string>();
  for (const article of directArticles) {
    for (const topic of unwrapStrapiCollection<Relation>(article.topics)) {
      const name = localizeTopic(topic, lang).name;
      if (topic.slug && name && includesQuery([name, topic.name], normalizedQuery)) topics.set(topic.slug, name);
    }
  }
  const topicLabel = getArchiveCopy(lang).topicFilterLabel;
  for (const [slug, title] of topics) {
    hits.push({
      id: `topic_${slug}`, type: "topic", title, slug, href: withLang(`/topic/${slug}`, lang),
      typeLabel: topicLabel, score: scoreMatch([title], normalizedQuery) + 17,
    });
  }
  for (const check of checks) {
    if (!includesQuery([check.title, check.claim, check.claimant, check.summary, check.context], normalizedQuery)) continue;
    hits.push({
      id: `check_${check.id}`, type: "factCheck", title: check.title, slug: check.slug,
      href: withLang(`/provera-cinjenica/${check.slug}`, lang),
      typeLabel: getFactCheckCopy(lang).title, subtitle: check.summary, publishedAt: check.checkedAt,
      score: scoreMatch([check.title], normalizedQuery) + scoreMatch([check.claim], normalizedQuery) / 2 + 16,
    });
  }

  hits.push(
    ...buildArticleHits(lang, filtered)
      .map((hit) => ({
        ...hit,
        score:
          scoreMatch([hit.title], normalizedQuery) +
          scoreMatch(hit.authors, normalizedQuery) / 2 +
          scoreMatch([hit.subtitle], normalizedQuery) / 2 +
          scoreMatch([hit.content], normalizedQuery) / 4 +
          24,
      }))
      .filter((hit) => hit.score > 0)
  );

  hits.push(
    ...teamMembers
      .filter((member) =>
        includesQuery([member.fullName, member.role, member.shortBio, member.location, member.longBio], normalizedQuery)
      )
      .map((member) => ({
        id: `person_${member.id}`,
        type: "person",
        title: member.fullName,
        subtitle: member.role,
        content: member.shortBio,
        slug: member.slug,
        href: withLang(`/people/${member.slug}`, lang),
        typeLabel: getTypeLabel("person", lang),
        contextLabel: member.location,
        score:
          scoreMatch([member.fullName], normalizedQuery) +
          scoreMatch([member.role, member.location], normalizedQuery) / 2 +
          scoreMatch([member.shortBio, member.longBio], normalizedQuery) / 5 +
          18,
      }))
  );

  hits.push(
    ...rightsCatalog
      .filter((right) => includesQuery([right.title, right.shortDescription], normalizedQuery))
      .map((right) => ({
        id: `human-right_${right.id}`,
        type: "humanRight",
        title: right.title,
        subtitle: right.shortDescription,
        slug: right.slug,
        href: withLang(`/ljudska-prava/${right.slug}`, lang),
        typeLabel: getTypeLabel("humanRight", lang),
        contextLabel: humanRightsCopy.humanRightsLabel,
        score:
          scoreMatch([right.title], normalizedQuery) +
          scoreMatch([right.shortDescription], normalizedQuery) / 3 +
          16,
      }))
  );

  hits.push(
    ...legalResources
      .filter((resource) =>
        includesQuery(
          [resource.title, resource.shortDescription, resource.legalArea, resource.countryOrFramework],
          normalizedQuery
        )
      )
      .map((resource) => ({
        id: `legal-resource_${resource.id}`,
        type: "legalResource",
        title: resource.title,
        subtitle: resource.shortDescription,
        content: resource.legalArea,
        slug: resource.slug,
        href: withLang(`/pravni-kompas/${resource.slug}`, lang),
        typeLabel: getTypeLabel("legalResource", lang),
        contextLabel: resource.legalArea || humanRightsCopy.legalCompassLabel,
        score:
          scoreMatch([resource.title], normalizedQuery) +
          scoreMatch([resource.shortDescription, resource.legalArea], normalizedQuery) / 3 +
          15,
      }))
  );

  hits.push(
    ...galleries
      .filter((gallery) =>
        includesQuery(
          [
            gallery.title,
            gallery.description,
            gallery.locationSummary,
            gallery.photographerLine,
            ...gallery.images.flatMap(image => [image.caption, image.alt]),
            gallery.topics.map((topic) => topic.name).join(" "),
          ],
          normalizedQuery
        )
      )
      .map((gallery) => ({
        id: `gallery_${gallery.id}`,
        type: "gallery",
        title: gallery.title,
        subtitle: gallery.locationSummary,
        content: gallery.description,
        slug: gallery.slug,
        href: withLang(getGalleryHref(gallery.slug), lang),
        typeLabel: getTypeLabel("gallery", lang),
        contextLabel: galleryLabel,
        publishedAt: gallery.galleryDate || gallery.publishedAt,
        score:
          scoreMatch([gallery.title], normalizedQuery) +
          scoreMatch([gallery.description, gallery.locationSummary], normalizedQuery) / 3 +
          14,
      }))
  );

  hits.push(
    ...documentaries
      .filter((documentary) =>
        includesQuery([documentary.title, documentary.description, documentary.location, documentary.director], normalizedQuery)
      )
      .map((documentary) => ({
        id: `documentary_${documentary.id}`,
        type: "documentary",
        title: documentary.title,
        subtitle: documentary.description,
        slug: documentary.slug,
        href: documentary.externalUrl || withLang("/dokumentarci", lang),
        external: Boolean(documentary.externalUrl),
        typeLabel: getTypeLabel("documentary", lang),
        contextLabel: documentary.location || documentaryCopy.label,
        publishedAt: documentary.date,
        authors: documentary.director ? [documentary.director] : undefined,
        score:
          scoreMatch([documentary.title], normalizedQuery) +
          scoreMatch([documentary.description, documentary.location, documentary.director], normalizedQuery) / 3 +
          13,
      }))
  );

  hits.push(
    ...storyMap.groups
      .filter((group) =>
        includesQuery(
          [
            group.name,
            group.canonicalName,
            group.country,
            group.region,
            group.entries.map((entry) => entry.title).join(" "),
          ],
          normalizedQuery
        )
      )
      .map((group) => ({
        id: `location_${group.slug}`,
        type: "location",
        title: group.name,
        subtitle: [group.region, group.country].filter(Boolean).join(" / ") || undefined,
        content: group.entries.slice(0, 3).map((entry) => entry.title).join(" • "),
        slug: group.slug,
        href: getStoryMapLocationLink(group.slug, lang),
        typeLabel: getTypeLabel("location", lang),
        contextLabel: storyMapLabel,
        score:
          scoreMatch([group.name, group.canonicalName], normalizedQuery) +
          scoreMatch([group.region, group.country], normalizedQuery) / 2 +
          scoreMatch(group.entries.map((entry) => entry.title), normalizedQuery) / 6 +
          11,
      }))
  );

  hits.sort((left, right) => right.score - left.score || (Date.parse(right.publishedAt || "") || 0) - (Date.parse(left.publishedAt || "") || 0));
  return resultsPage(hits, page);
}
