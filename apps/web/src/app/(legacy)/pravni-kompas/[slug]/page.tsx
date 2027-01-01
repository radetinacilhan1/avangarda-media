import type { Metadata } from "next";

import { OpenLeaf, type LeafAction } from "@/components/open-leaf";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getDictionary, resolveLang } from "@/lib/i18n";
import {
  fetchLegalResourceBySlug,
  getHumanRightsCopy,
  getLegalCompassSeo,
} from "@/lib/human-rights";
import { resolveLegalDocumentSource, sanitizeLegalDocxFilename, sanitizeLegalPdfFilename } from "@/lib/legal-document-source";
import { buildLegalDocumentEndpoint, getSafeOfficialSourceUrl } from "@/lib/legal-resource-links";
import { buildPageTitle, buildSeoMetadata } from "@/lib/seo";
import { formatDisplayDate } from "@/lib/strapi";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

type SearchParamValue = string | string[] | undefined;

const unavailableDocumentCopy = {
  sr: ["Dokument trenutno nije dostupan", "Zvanični dokument nije povezan ili javna isporuka PDF-a trenutno nije omogućena."],
  en: ["The document is currently unavailable", "No official document is connected, or public PDF delivery is not currently available."],
  tr: ["Belge şu anda kullanılamıyor", "Resmî belge bağlı değil veya PDF dosyasının herkese açık sunumu şu anda etkin değil."],
  fr: ["Le document est actuellement indisponible", "Aucun document officiel n’est lié ou la diffusion publique du PDF n’est pas disponible."],
  de: ["Das Dokument ist derzeit nicht verfügbar", "Es ist kein offizielles Dokument verknüpft oder die öffentliche PDF-Auslieferung ist derzeit nicht verfügbar."],
  es: ["El documento no está disponible actualmente", "No hay un documento oficial vinculado o la entrega pública del PDF no está disponible."],
  el: ["Το έγγραφο δεν είναι διαθέσιμο αυτή τη στιγμή", "Δεν έχει συνδεθεί επίσημο έγγραφο ή η δημόσια διάθεση του PDF δεν είναι ενεργή."],
  ar: ["الوثيقة غير متاحة حاليًا", "لا توجد وثيقة رسمية مرتبطة أو أن الإتاحة العامة لملف PDF غير مفعّلة حاليًا."],
} as const;

const downloadDocxCopy = {
  sr: "Preuzmi DOCX", en: "Download DOCX", tr: "DOCX indir", fr: "Télécharger le DOCX",
  de: "DOCX herunterladen", es: "Descargar DOCX", el: "Λήψη DOCX", ar: "تنزيل DOCX",
} as const;

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, SearchParamValue>;
}): Promise<Metadata> {
  const lang = resolveLang(searchParams.lang);
  const copy = getHumanRightsCopy(lang);
  const item = await fetchLegalResourceBySlug(lang, params.slug);
  const seo = getLegalCompassSeo(lang);

  return buildSeoMetadata({
    lang,
    pathname: `/pravni-kompas/${params.slug}`,
    availableLanguages: item?.availableLanguages,
    noIndex: !item,
    canonicalLang: item?.availableLanguages?.includes(lang) === false ? "sr" : lang,
    title: item?.seoTitle || buildPageTitle(item?.title || copy.legalCompassLabel),
    description: item?.seoDescription || item?.shortDescription || seo.description,
  });
}

export default async function LegalResourceDetailPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: Record<string, SearchParamValue>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getHumanRightsCopy(lang);
  const item = await fetchLegalResourceBySlug(lang, params.slug);
  const documentSource = item ? await resolveLegalDocumentSource(item) : null;
  const officialSourceUrl = getSafeOfficialSourceUrl(item?.officialSourceUrl);
  const canRequestPdf = documentSource?.kind === "pdf" || documentSource?.kind === "verified-pdf";
  const canDownloadDocx = documentSource?.kind === "docx";
  const pdfOpenUrl = item && canRequestPdf ? buildLegalDocumentEndpoint(item.slug, lang, "inline") : "";
  const pdfDownloadHref = item && (canRequestPdf || canDownloadDocx) ? buildLegalDocumentEndpoint(item.slug, lang, "attachment") : "";
  const pdfDownloadFilename = item ? (canDownloadDocx ? sanitizeLegalDocxFilename : sanitizeLegalPdfFilename)(item.slug || item.fileLabel || item.title) : "";
  const [unavailableTitle, unavailableCopy] = unavailableDocumentCopy[lang];

  const actions: LeafAction[] = [];
  if (item) {
    if (item.sourceName) actions.push({ title: copy.officialSourceLabel, description: item.sourceName });
    if (officialSourceUrl) actions.push({
      title: copy.openSourceLabel, description: item.sourceName || item.title, href: officialSourceUrl,
    });
    if (item.dateUpdated) actions.push({ title: copy.updatedLabel, description: formatDisplayDate(item.dateUpdated, lang) });
    if (pdfOpenUrl) actions.push({ title: copy.openPdfLabel, description: item.fileLabel || item.title, href: pdfOpenUrl });
    if (pdfDownloadHref) actions.push({
      title: canDownloadDocx ? downloadDocxCopy[lang] : copy.downloadPdfLabel,
      description: item.fileLabel || item.title, href: pdfDownloadHref, download: pdfDownloadFilename,
    });
    if (documentSource?.kind === "unavailable") actions.push({ title: unavailableTitle, description: unavailableCopy });
  }

  return (
    <>
      <SiteHeader lang={lang} currentPath={`/pravni-kompas/${params.slug}`} activeNav="archive" />

      {item ? <OpenLeaf lang={lang} item={item} actions={actions}/> : (
        <main className="site-main">
          <div className="page-shell page-shell--resource-hub">
            <section className="panel empty-state resource-hub__empty">
              <h3>{copy.notFoundTitle}</h3>
              <p>{copy.notFoundCopy}</p>
            </section>
          </div>
        </main>
      )}

      <SiteFooter lang={lang} t={t} />
    </>
  );
}
