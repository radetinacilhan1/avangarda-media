import sanitizeHtml from "sanitize-html";

import { getAboutNavigationGroup } from "@/lib/about";
import type { AssistantConversationMessage, AssistantResponseLink } from "@/lib/assistant-contract";
import type { AssistantEvidence } from "@/lib/assistant-model";
import { articleDocumentHref, articleDocumentLabels, getArticleDocuments } from "@/lib/article-documents";
import { canonicalAuthorSlug } from "@/lib/author-aliases";
import { getDocumentaryUiCopy } from "@/lib/documentaries";
import { getFactCheckCopy } from "@/lib/fact-check-copy";
import { normalizeFactCheck } from "@/lib/fact-checks";
import { getGalleryLabel } from "@/lib/galleries";
import { getFrameworkLabel, getHumanRightsCopy, getLegalResourceTypeLabel,
  type LegalResourceFramework, type LegalResourceType } from "@/lib/human-rights";
import { getDictionary, isLang, withLang, type Lang } from "@/lib/i18n";
import { getInteractiveLabel } from "@/lib/interactive";
import { getInteractiveListingCopy, type InteractiveSlug } from "@/lib/interactive-listing";
import { buildLegalDocumentEndpoint, getSafeOfficialSourceUrl, isOfficialPdfUrl } from "@/lib/legal-resource-links";
import { SITE_URL } from "@/lib/seo";
import { getShowcaseSections } from "@/lib/showcase-sections";
import { getStoryMapLabel, resolveExistingStoryLocationHref } from "@/lib/story-map";
import { getStrapiMediaUrl, strapiGet, unwrapStrapiCollection, unwrapStrapiSingle } from "@/lib/strapi";

export type AssistantQuery = {
  message: string;
  lang: Lang;
  currentPath?: string;
  history?: AssistantConversationMessage[];
  contextPaths?: string[];
};

type Row = Record<string, unknown>;
type PublicSource = {
  link: AssistantResponseLink;
  kind?: string;
  author?: string;
  body: string;
  pdf?: string;
  pdfRevision?: string;
};
type Collection = {
  endpoint: string;
  route: string;
  title?: string;
  kind: string;
  copy: string[];
  fields?: string[];
  published?: boolean;
  active?: string;
  pagination?: "rest";
  populate?: Record<string, string[]>;
};

const authorsFields = ["name", "slug"];
const collectionProjections: Collection[] = [
  {
    endpoint: "articles", route: "/a", kind: "article", copy: ["title", "subtitle", "content", "focus"],
    fields: ["year"], published: true,
    populate: { authors: authorsFields, locations: ["name"], topics: ["name"], documents: ["title", "description", "linkLabel"] },
  },
  {
    endpoint: "legal-resources", route: "/pravni-kompas", kind: "legal resource", published: true,
    copy: ["title", "shortDescription", "body", "legalArea", "whatIsThisFor", "whoCanUseIt", "whenToUseIt", "sourceName", "fileLabel"],
    fields: ["type", "countryOrFramework", "officialSourceUrl"], populate: { pdfFile: ["url", "mime"], downloadableFile: ["url", "mime"] },
  },
  {
    endpoint: "human-rights", route: "/ljudska-prava", kind: "human right", published: true,
    copy: ["title", "shortDescription", "body", "whatItMeans", "whyItMatters", "everydayExamples", "legalBasis", "internationalFramework", "serbiaFramework"],
  },
  {
    endpoint: "galleries", route: "/galerije", kind: "photo gallery", published: true,
    copy: ["title", "description", "locationSummary"],
    fields: ["galleryDate", "photographerName"], populate: { authors: authorsFields, images: ["caption", "altText"] },
  },
  {
    endpoint: "documentaries", route: "/dokumentarci", kind: "documentary description",
    copy: ["title", "description", "location", "director", "duration"], fields: ["date"], active: "isActive",
  },
  {
    endpoint: "fact-checks", route: "/provera-cinjenica", kind: "fact check", published: true, pagination: "rest",
    copy: ["title", "claim", "summary", "context"], fields: ["rating", "claimant", "responsiblePerson", "checkedAt"],
  },
  {
    endpoint: "team-members", route: "/people", kind: "public profile", title: "fullName",
    copy: ["role", "shortBio", "longBio", "quote"], fields: ["fullName", "portfolioEnabled"], active: "isActive",
  },
  {
    endpoint: "authors", route: "/author", kind: "author", title: "name",
    copy: ["bio"], fields: ["name"],
  },
  {
    endpoint: "topics", route: "/topic", kind: "topic", title: "name",
    copy: ["name"],
  },
  {
    endpoint: "locations", route: "/mapa", kind: "map location", title: "name",
    copy: ["name", "description"], fields: ["country", "region", "latitude", "longitude"], active: "active",
  },
];

const publicPages = [
  "/o-nama", "/contact", "/editorial-principle", "/impresum", "/contribute", "/podrzi", "/help",
  "/privacy-policy", "/cookie-policy", "/terms-of-use", "/sistem", "/teren", "/tisina", "/kontra",
  "/interaktivno", "/interaktivno/moc", "/interaktivno/rogozna", "/interaktivno/cekaonica",
  "/interaktivno/algoritam", "/interaktivno/neutralni-covek",
  "/mapa", "/ljudska-prava", "/pravni-kompas", "/dokumentarci", "/galerije", "/topics", "/archive", "/provera-cinjenica",
] as const;

const policyPageKeywords: Record<Lang, readonly [string, string, string, string, string, string]> = {
  sr: ["saradnja prilozi", "podrška donacije", "pomoć pitanja", "politika privatnosti lični podaci", "kolačići", "uslovi korišćenja"],
  en: ["contribute collaborate pitch submission", "support donations", "help frequently asked questions", "privacy policy personal data", "cookie preferences", "terms conditions use"],
  tr: ["katkı işbirliği gönderim", "destek bağış", "yardım sık sorulan sorular", "gizlilik politikası kişisel veriler", "çerezler", "kullanım koşulları"],
  fr: ["contribuer collaboration soumettre", "soutien dons", "aide questions fréquentes", "politique de confidentialité données personnelles", "cookies", "conditions utilisation"],
  de: ["mitwirken zusammenarbeit einreichen", "unterstützung spenden", "hilfe häufige fragen", "datenschutz personenbezogene daten", "cookies", "nutzungsbedingungen"],
  es: ["contribuir colaboración enviar", "apoyo donaciones", "ayuda preguntas frecuentes", "política de privacidad datos personales", "cookies", "condiciones de uso"],
  el: ["συνεισφορά συνεργασία υποβολή", "υποστήριξη δωρεές", "βοήθεια συχνές ερωτήσεις", "πολιτική απορρήτου προσωπικά δεδομένα", "cookies", "όροι χρήσης"],
  ar: ["المساهمة التعاون إرسال", "دعم تبرعات", "مساعدة أسئلة شائعة", "سياسة الخصوصية البيانات الشخصية", "ملفات تعريف الارتباط", "شروط الاستخدام"],
};

const PAGE_SIZE = 24;
const EVIDENCE_LIMIT = 6;
const PDF_READ_LIMIT = 3;
const PDF_WARM_LIMIT = 8;
const PDF_WARM_TTL = 15 * 60 * 1000;
const recentPdfTexts = new Map<string, {text: string; expires: number}>();
const sourceTimeout = 15_000;
const serbianCyrillic = "абвгдђежзијклљмнњопрстћуфхцчџш";
const serbianLatin = "a b v g d dj e z z i j k l lj m n nj o p r s t c u f h c c dz s".split(" ");

function plainText(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return "";
  const withSpaces = value.replace(/<\/(?:p|div|li|h[1-6]|td|th)>|<br\s*\/?>/gi, " ");
  return sanitizeHtml(withSpaces, { allowedTags: [], allowedAttributes: {}, nonTextTags: ["script", "style", "noscript", "template", "svg", "textarea"] })
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ").trim();
}

function local(record: Row, field: string, lang: Lang) {
  return (lang !== "sr" && plainText(record[`${field}_${lang}`])) || plainText(record[field]);
}

function normalize(value: string) {
  return value.toLowerCase()
    .replace(/[абвгдђежзијклљмнњопрстћуфхцчџш]/g, (letter) => serbianLatin[serbianCyrillic.indexOf(letter)])
    .normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/đ/g, "dj").replace(/ı/g, "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function localizedQueryFields(fields: string[], lang: Lang) {
  return lang === "sr" ? fields : fields.flatMap((field) => [field, `${field}_${lang}`]);
}

function collectionPath(collection: Collection, lang: Lang, offset: number) {
  const fields = new Set(["id", "slug", "updatedAt", ...localizedQueryFields(collection.copy, lang), ...(collection.fields || [])]);
  const query = new URLSearchParams({ "sort[0]": "id:asc" });
  if (collection.active) {
    query.set(`filters[${collection.active}][$eq]`, "true");
    fields.add(collection.active);
  }
  if (collection.published) {
    query.set("filters[publishedAt][$notNull]", "true");
    fields.add("publishedAt");
  }
  if (collection.pagination === "rest") {
    query.set("pagination[page]", String(offset / PAGE_SIZE + 1));
    query.set("pagination[pageSize]", String(PAGE_SIZE));
  } else {
    query.set("start", String(offset));
    query.set("limit", String(PAGE_SIZE));
  }
  [...fields].forEach((field, index) => query.set(`fields[${index}]`, field));
  for (const [relation, names] of Object.entries(collection.populate || {})) {
    const projection = relation === "images" ? localizedQueryFields(names, lang) : names;
    projection.forEach((field, index) => query.set(`populate[${relation}][fields][${index}]`, field));
  }
  if (collection.endpoint === "articles") {
    ["url", "mime", "size"].forEach((field, index) => query.set(`populate[documents][populate][pdfFile][fields][${index}]`, field));
  }
  return `/api/${collection.endpoint}?${query}`;
}

function downloadableMedia(value: unknown) {
  const file = unwrapStrapiSingle<Row>(value);
  return file && typeof file.url === "string" ? { url: getStrapiMediaUrl(file.url), mime: file.mime } : null;
}

function sourceFromRecord(collection: Collection, row: Row, lang: Lang): PublicSource[] {
  if (collection.published && !row.publishedAt) return [];
  if (collection.active && row[collection.active] !== true) return [];
  if (collection.endpoint === "team-members" && row.portfolioEnabled === false) return [];

  const slug = typeof row.slug === "string" && /^[\p{L}\p{N}-]{1,180}$/u.test(row.slug) ? row.slug : "";
  const titleField = collection.title || "title";
  const title = local(row, titleField, lang);
  if (!slug || !title) return [];
  const recordSlug = collection.endpoint === "authors" ? canonicalAuthorSlug(slug) : slug;
  const encodedSlug = encodeURIComponent(recordSlug);

  let href = withLang(`${collection.route}/${encodedSlug}`, lang);
  if (collection.endpoint === "documentaries") href = withLang(`${collection.route}#dokumentarac-${encodedSlug}`, lang);
  if (collection.endpoint === "locations") {
    const location = resolveExistingStoryLocationHref(row, lang);
    if (!location) return [];
    href = location;
  }
  const author = unwrapStrapiCollection<Row>(row.authors).map((entry) => plainText(entry.name)).filter(Boolean).join(", ");
  const places = unwrapStrapiCollection<Row>(row.locations).map((entry) => plainText(entry.name));
  const topics = unwrapStrapiCollection<Row>(row.topics).map((entry) => plainText(entry.name));
  const photoDescriptions = unwrapStrapiCollection<Row>(row.images).flatMap((entry) => [
    local(entry, "caption", lang),
    local(entry, "altText", lang),
  ]);
  const copy = [...collection.copy.filter((field) => field !== titleField).map((field) => local(row, field, lang)), ...places, ...topics, ...photoDescriptions];
  const facts = (collection.fields || []).map((field) => typeof row[field] === "number" ? String(row[field]) : plainText(row[field]));
  const link: AssistantResponseLink = { href, title, label: title };
  const pdfRevision = typeof row.updatedAt === "string" ? row.updatedAt : "";

  if (collection.endpoint === "legal-resources") {
    const typeLabel = getLegalResourceTypeLabel(row.type as LegalResourceType, lang);
    const framework = row.countryOrFramework ? getFrameworkLabel(row.countryOrFramework as LegalResourceFramework, lang) : "";
    const legalCopy = getHumanRightsCopy(lang);
    const official = getSafeOfficialSourceUrl(typeof row.officialSourceUrl === "string" ? row.officialSourceUrl : "");
    const attached = downloadableMedia(row.pdfFile) || downloadableMedia(row.downloadableFile);
    const directPdf = isOfficialPdfUrl(official) ? official : "";
    link.type = typeLabel;
    link.description = local(row, "shortDescription", lang).slice(0, 160);
    link.actions = [];
    if (attached || directPdf) {
      link.actions.push({
        href: buildLegalDocumentEndpoint(slug, lang, "attachment"),
        label: !attached || attached.mime === "application/pdf" ? legalCopy.downloadPdfLabel : legalCopy.downloadDocumentLabel,
        external: true,
      });
    }
    if (official) link.actions.push({ href: official, label: legalCopy.openSourceLabel, external: true });
    const pdf = attached?.mime === "application/pdf" ? attached.url : directPdf;
    return [{ link, kind: collection.kind, body: [typeLabel, framework, ...copy].filter(Boolean).join("\n"), pdf, pdfRevision }];
  }

  if (collection.endpoint === "fact-checks") {
    const check = normalizeFactCheck(row, lang);
    if (!check) return [];
    return [{
      link: { href: withLang(`${collection.route}/${encodedSlug}`, check.canonicalLang), title: check.title, label: check.title },
      body: [check.claim, check.summary, check.context, check.rating, ...check.corrections.map(({ note }) => note)].map(plainText).filter(Boolean).join("\n"),
      kind: collection.kind,
      author: check.responsiblePerson,
    }];
  }

  const documents = collection.endpoint === "articles" ? getArticleDocuments(row.documents).map((document) => ({
    link: {
      ...link,
      href: articleDocumentHref(slug, document.id),
      title: document.title,
      label: document.title,
      actions: [{ href: articleDocumentHref(slug, document.id), label: articleDocumentLabels[lang][1], external: true }],
    },
    body: [title, plainText(document.description)].filter(Boolean).join("\n"),
    kind: "article attachment",
    pdf: document.url,
    pdfRevision,
  })) : [];

  // The requested projections deliberately exclude editorial notes and private fields.
  return [{ link, author, kind: collection.kind, body: [...copy, ...facts].filter(Boolean).join("\n") }, ...documents];
}

function recordKey(path: string) {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "";
  const url = new URL(path, SITE_URL);
  const segments = url.pathname.split("/").filter(Boolean);
  if (isLang(segments[0])) segments.shift();
  const route = `/${segments.join("/")}`;
  if (route === "/mapa") return route + (url.searchParams.get("location") || "");
  if (route === "/dokumentarci") return route + url.hash;
  return route;
}

function contextFor(input: AssistantQuery, tokenize: (text: string) => string[]) {
  const question = normalize(input.message);
  const refersToPage = /(?:^|\s)(?:ovaj|ovom|ovoga|ovog|this|cet|cette|bu|diesen|dieser|dieses|este|esta|αυτο|αυτοσ|هذا|هذه)(?=\s|$)/.test(question);
  const isFollowUp = /^(?:ko (?:(?:ga|ju|je) )?(?:je )?napisa(?:o|la)|ko je autor|who wrote (?:it|this|that)|who is the author|qui (?:l a ecrit|en est l auteur|a ecrit ce texte)|(?:bunu |bu yaziyi )?kim yazdi|wer (?:hat (?:es|ihn|sie|das|den text|den artikel) geschrieben|ist der autor)|quien (?:l[oa] escribio|es el autor)|ποιο[σς] (?:το|την?) εγραψε|من (?:كتبه|كتبها|هو المؤلف)|gde da ga preuzmem|where can i download it)(?:$|\s)/.test(question);
  const previousQuestion = [...(input.history || [])].reverse().find((entry) => entry.role === "user")?.text || "";
  const pinPaths = refersToPage || isFollowUp ? (input.contextPaths || []).map(recordKey).filter(Boolean) : [];
  const current = recordKey(input.currentPath || "/");
  if (current !== "/") {
    if (refersToPage) pinPaths.unshift(current);
    else if (isFollowUp && !pinPaths.length) pinPaths.push(current);
  }
  const text = isFollowUp && previousQuestion ? `${input.message} ${previousQuestion}` : input.message;
  return { tokens: Array.from(new Set(tokenize(normalize(text)))).slice(0, 18), pinPaths };
}

function matchScore(tokens: string[], text: string) {
  const parts = normalize(text).split(" ");
  const words = new Set(parts);
  let total = 0;
  for (const word of tokens) {
    if (words.has(word)) total += 3;
    else if (word.length >= 5) {
      const prefix = word.slice(0, Math.max(5, word.length - 3));
      if (parts.some((entry) => entry.startsWith(prefix))) total += 1;
    }
  }
  return total;
}

function bestExcerpt(content: string, tokens: string[], limit = 1_400) {
  const slots = content.match(/[\s\S]{1,1150}(?=\s|$)|\S{1151,}/g) || [];
  let best = 0;
  let bestScore = 0;
  slots.forEach((excerpt, index) => {
    const score = matchScore(tokens, excerpt);
    if (score > bestScore) { best = index; bestScore = score; }
  });
  const excerpt = best > 0 ? `${slots[0].slice(0, 210)}\n…\n${slots[best]}` : (slots[0] || "");
  return { score: bestScore, excerpt: excerpt.slice(0, limit) };
}

function getPublicPageKeywords(lang: Lang) {
  const dictionary = getDictionary(lang);
  const about = getAboutNavigationGroup(lang);
  const labels = Object.fromEntries(about.children.map(({ key, label }) => [key, label]));
  const rights = getHumanRightsCopy(lang);
  const [contribute, support, help, privacy, cookies, terms] = policyPageKeywords[lang];
  const keywords: Record<string, string> = {
    "/o-nama": [about.label, labels.who, labels.people].join(" "),
    "/contact": dictionary.contact,
    "/editorial-principle": labels.principle,
    "/impresum": labels.impressum,
    "/contribute": contribute,
    "/podrzi": support,
    "/help": help,
    "/privacy-policy": privacy,
    "/cookie-policy": cookies,
    "/terms-of-use": terms,
    "/interaktivno": getInteractiveLabel(lang),
    "/mapa": getStoryMapLabel(lang),
    "/ljudska-prava": rights.humanRightsLabel,
    "/pravni-kompas": rights.legalCompassLabel,
    "/dokumentarci": getDocumentaryUiCopy(lang).label,
    "/galerije": getGalleryLabel(lang),
    "/topics": dictionary.themesLabel,
    "/archive": dictionary.archivePageLabel,
    "/provera-cinjenica": getFactCheckCopy(lang).title,
  };
  for (const section of getShowcaseSections(lang)) keywords[section.href] = section.title;
  for (const path of publicPages) {
    if (!path.startsWith("/interaktivno/")) continue;
    const copy = getInteractiveListingCopy(lang, path.slice("/interaktivno/".length) as InteractiveSlug);
    keywords[path] = [copy.formatLabel, ...copy.tags, copy.description].join(" ");
  }
  return keywords;
}

async function publicPage(path: string, lang: Lang, signal: AbortSignal): Promise<PublicSource | null> {
  const href = withLang(path, lang);
  const response = await fetch(new URL(href, SITE_URL), {
    redirect: "error", signal, next: { revalidate: 300, tags: ["avangarda-public-cms"] },
  });
  if (!response.ok || !response.headers.get("content-type")?.includes("text/html") || !response.body) return null;
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let html = "";
  try {
    for (let bytes = 0; bytes < 750_000;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      html += decoder.decode(value, { stream: true });
      if (html.includes("</main>")) break;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  const main = html.match(/<main\b[^>]*>([\s\S]*?)(?:<\/main>|$)/i)?.[1];
  const title = plainText(main?.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1]);
  const body = plainText(main);
  return title && body ? { link: { href, title, label: title }, kind: "public page", body } : null;
}

function pdfTextCacheKey(source: Pick<PublicSource, "pdf" | "pdfRevision">) {
  return source.pdf ? `${source.pdfRevision || ""}\n${source.pdf}` : "";
}

function getWarmPdfText(key: string) {
  const cached = recentPdfTexts.get(key);
  if (cached && cached.expires > Date.now()) return cached.text;
  if (cached) recentPdfTexts.delete(key);
  return "";
}

function rememberPdfText(key: string, text: string) {
  recentPdfTexts.delete(key);
  recentPdfTexts.set(key, { text, expires: Date.now() + PDF_WARM_TTL });
  if (recentPdfTexts.size > PDF_WARM_LIMIT) {
    const oldest = recentPdfTexts.keys().next().value;
    if (oldest) recentPdfTexts.delete(oldest);
  }
}

export async function getAssistantEvidence(input: AssistantQuery, tokenize: (text: string) => string[]) {
  const { tokens, pinPaths } = contextFor(input, tokenize);
  if (!tokens.length && !pinPaths.length) return [];

  const ranked: Array<{ score: number; source: PublicSource; excerpt: string; pdfExcerpt: string }> = [];
  function consider(source: PublicSource) {
    const path = recordKey(source.link.href);
    const pin = pinPaths.indexOf(path);
    const titleScore = matchScore(tokens, source.link.title || "");
    const authorScore = matchScore(tokens, source.author || "");
    const { excerpt, score: bodyScore } = bestExcerpt(source.body, tokens);
    const warmText = source.pdf ? getWarmPdfText(pdfTextCacheKey(source)) : "";
    const pdf = bestExcerpt(warmText, tokens, 1_200);
    const score = (pin < 0 ? 0 : 100 - pin * 8) + titleScore * 5 + authorScore * 3 + bodyScore + pdf.score;
    if (score < 6) return;
    ranked.push({ score, source, excerpt, pdfExcerpt: pdf.excerpt });
    ranked.sort((a, b) => b.score - a.score);
    if (ranked.length > EVIDENCE_LIMIT * 2) ranked.pop();
  }

  const signal = AbortSignal.timeout(sourceTimeout);
  const scans = collectionProjections.map((collection) => async () => {
    const seenIds = new Set<string>();
    let offset = 0;
    while (!signal.aborted) {
      const response = await strapiGet<{ data: unknown; meta?: { pagination?: { total?: number } } }>(
        collectionPath(collection, input.lang, offset),
      );
      const batch = unwrapStrapiCollection<Row>(response);
      if (signal.aborted || !batch.length) break;
      for (const row of batch) {
        const identity = String(row.id || row.slug || "");
        if (!identity || seenIds.has(identity)) return;
        seenIds.add(identity);
        sourceFromRecord(collection, row, input.lang).forEach(consider);
      }
      offset += batch.length;
      const total = response?.meta?.pagination?.total;
      if (typeof total === "number" && offset >= total) break;
      if (collection.pagination === "rest" && batch.length < PAGE_SIZE) break;
    }
  });
  const keywords = getPublicPageKeywords(input.lang);
  const pages = publicPages
    .map((path) => ({
      path,
      score: matchScore(tokens, path) + matchScore(tokens, keywords[path] || "") * 2 + (pinPaths.includes(path) ? 100 : 0),
    }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, 4);
  const pagePaths = pages.length ? pages.map(({ path }) => path) : ["/o-nama", "/editorial-principle"];
  scans.unshift(...pagePaths.map((path) => async () => {
    const page = await publicPage(path, input.lang, signal);
    if (page && !signal.aborted) consider(page);
  }));

  let cursor = 0;
  const workers = Array.from({ length: 4 }, async () => {
    while (!signal.aborted && cursor < scans.length) {
      const next = scans[cursor++];
      await next().catch(() => undefined);
    }
  });
  await Promise.race([Promise.all(workers), new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }))]);

  const selected = ranked.slice(0, EVIDENCE_LIMIT);
  const pdfsToRead = new Set(selected.filter(({ source, pdfExcerpt }) => source.pdf && !pdfExcerpt)
    .slice(0, PDF_READ_LIMIT).map(({ source }) => pdfTextCacheKey(source)));
  const readAssistantPdf = pdfsToRead.size
    ? (await import("@/lib/assistant-pdf").catch(() => null))?.readAssistantPdf : null;
  return Promise.all(selected.map(async ({ source, excerpt, pdfExcerpt }): Promise<AssistantEvidence> => {
    const key = pdfTextCacheKey(source);
    if (source.pdf && readAssistantPdf && pdfsToRead.has(key)) {
      const text = await readAssistantPdf(source.pdf, source.pdfRevision || "");
      if (text) {
        rememberPdfText(key, text);
        pdfExcerpt = bestExcerpt(text, tokens, 1_200).excerpt;
      }
    }
    return {
      link: source.link,
      kind: source.kind,
      author: source.author,
      excerpt: pdfExcerpt ? `${excerpt}\n\nPDF text excerpt:\n${pdfExcerpt}` : excerpt,
    };
  }));
}
