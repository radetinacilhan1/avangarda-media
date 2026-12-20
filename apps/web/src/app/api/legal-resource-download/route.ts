import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { fetchLegalResourceBySlug } from "@/lib/human-rights";
import type { Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/seo";
import {
  fetchLegalPdf,
  fetchLegalDocx,
  resolveLegalDocumentSource,
  sanitizeLegalPdfFilename,
  sanitizeLegalDocxFilename,
} from "@/lib/legal-document-source";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";
export const runtime = "nodejs";

const SUPPORTED_LOCALES = new Set<Lang>(["sr", "en", "tr", "fr", "de", "es", "el", "ar"]);

function getLocale(value: string | null): Lang {
  return value && SUPPORTED_LOCALES.has(value as Lang) ? (value as Lang) : "sr";
}

function isValidSlug(value: string) {
  return value.length > 0 && value.length <= 160 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

function noStoreJson(error: string, status: number) {
  return NextResponse.json(
    { error },
    {
      status,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "CDN-Cache-Control": "no-store",
        "Vercel-CDN-Cache-Control": "no-store",
      },
    },
  );
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const slug = (requestUrl.searchParams.get("slug") || "").trim().toLowerCase();
  const locale = getLocale(requestUrl.searchParams.get("locale"));
  const disposition = requestUrl.searchParams.get("mode") === "inline" ? "inline" : "attachment";

  if (!isValidSlug(slug)) {
    return noStoreJson("INVALID_LEGAL_RESOURCE", 400);
  }

  try {
    const item = await fetchLegalResourceBySlug(locale, slug);
    if (!item) {
      return noStoreJson("LEGAL_RESOURCE_NOT_FOUND", 404);
    }

    const source = await resolveLegalDocumentSource(item);
    if (source.kind !== "pdf" && source.kind !== "verified-pdf" && source.kind !== "docx") {
      return noStoreJson("PDF_NOT_AVAILABLE", 404);
    }

    // The destination here is a fixed, reviewed URL, never a request parameter.
    const original = source.kind === "verified-pdf"
      ? () => new Response(null, { status: 307, headers: { Location: source.url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } })
      : null;
    if (disposition === "inline" && original) return original();

    const isDocx = source.kind === "docx";
    let document;
    try {
      document = isDocx ? await fetchLegalDocx(source.url) : await fetchLegalPdf(source.url);
    } catch (error) {
      // Some institutions refuse server-side requests. The reader can still save
      // the reviewed original from the publisher. Never redirect a generic CMS URL.
      if (original && !(error instanceof Error && ["INVALID_PDF_SIGNATURE", "DOCUMENT_TOO_LARGE"].includes(error.message))) return original();
      throw error;
    }
    if (source.kind === "verified-pdf" && createHash("sha256").update(document.bytes).digest("hex") !== source.sha256)
      return noStoreJson("OFFICIAL_DOCUMENT_CHANGED", 502);
    const filename = (isDocx ? sanitizeLegalDocxFilename : sanitizeLegalPdfFilename)(item.slug || item.fileLabel || item.title);
    const servedDisposition = isDocx ? "attachment" : disposition;
    // The verified original is also the final destination of the inline redirect.
    const canonical = source.kind === "verified-pdf"
      ? source.url
      : `${SITE_URL}/api/legal-resource-download?slug=${slug}&locale=sr&mode=inline`;

    return new Response(document.bytes, {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "CDN-Cache-Control": "no-store",
        "Content-Disposition": `${servedDisposition}; filename="${filename}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Content-Length": String(document.bytes.byteLength),
        "Content-Type": document.contentType,
        Link: `<${canonical}>; rel="canonical"`,
        "X-Content-Type-Options": "nosniff",
        "Vercel-CDN-Cache-Control": "no-store",
      },
    });
  } catch {
    return noStoreJson("LEGAL_DOCUMENT_UNAVAILABLE", 502);
  }
}
