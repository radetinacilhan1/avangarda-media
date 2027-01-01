import "server-only";

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

import type { LegalResourceItem } from "@/lib/human-rights";

const FETCH_TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 5;
export const MAX_LEGAL_DOCUMENT_BYTES = 15 * 1024 * 1024;
const PDF_PROBE_BYTES = 1_024;

type PdfSourceKind = "pdfFile" | "downloadableFile" | "officialSourceUrl";
const DOCX_CONTENT_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type LegalDocumentSource =
  | { kind: "verified-pdf"; source: "officialSourceUrl"; url: string; sha256: string }
  | {
      kind: "docx";
      source: "pdfFile" | "downloadableFile";
      url: string;
      contentType: string;
      status: number;
    }
  | {
      kind: "pdf";
      source: PdfSourceKind;
      url: string;
      contentType: string;
      status: number;
    }
  | {
      kind: "official-page";
      source: "officialSourceUrl";
      url: string;
      contentType: string;
      status: number;
    }
  | {
      kind: "unavailable";
      source: null;
      url: "";
      contentType: "";
      status: 0;
    };

// Fingerprints from the reviewed Strapi seed. Only an exact published record may use this direct source.
const verifiedPdfs = new Map<string, { type: string; url: string; sha256: string }>([
  ["porodicni-zakon", { type: "law",
    url: "https://www.vrh.sud.rs/sites/default/files/attachments/%D0%9F%D0%BE%D1%80%D0%BE%D0%B4%D0%B8%D1%87%D0%BD%D0%B8%20%D0%B7%D0%B0%D0%BA%D0%BE%D0%BD%20109-25.pdf",
    sha256: "c6c08c2a3d5c0e93b98f40e38e6b916eb2101d580e965c22eceaabcb2a28e672" }],
  ["evropska-konvencija-o-ljudskim-pravima", { type: "international_document",
    url: "https://www.echr.coe.int/documents/604084/839313/Convention_SRP.pdf/193521ba-6c28-0e04-211c-0ec52b488d12?version=1.1&t=1675077932530&download=true",
    sha256: "a27d6b3bdb8f2fba9aa84fe6369889571144132d87c0e3af23412bd477725073" }],
  ["konvencija-un-o-pravima-deteta", { type: "international_document",
    url: "https://www.unicef.org/serbia/media/3186/file/Konvencija%20o%20pravima%20deteta.pdf",
    sha256: "a00fb8fad9c8f276b4b6b9ca595460cee4ed5bd9ea67d9ac1c41d2238f2ac4e1" }],
  ["konvencija-un-o-pravima-osoba-sa-invaliditetom", { type: "international_document",
    url: "https://www.parlament.gov.rs/upload/archive/files/lat/pdf/zakoni/2009/980-09Lat.pdf",
    sha256: "69b945d2719f19943eb908db4d43b57e41de9344c5e10d8a563f8c487921cedc" }],
  ["predstavka-evropskom-sudu-za-ljudska-prava", { type: "template",
    url: "https://www.echr.coe.int/documents/604084/839313/Application_Form_SRP.pdf/da273f2e-1995-fef2-38db-17edf4fe1fc5?version=1.1&t=1675077661441&download=true",
    sha256: "e4bc58f8cddb9863e11fc13576ae4933af5a337662bd8159540235b912e6c7fe" }],
  ["esljp-obrazac-punomocja", { type: "template",
    url: "https://www.echr.coe.int/documents/604084/839313/Authority_Form_SRP.pdf/d06b3bec-c3a3-e36b-faa4-8b42a561ac1e?version=1.1&t=1675078040057&download=true",
    sha256: "f17728b8380d447c2fdc14400b9b4cd1c8cc68cb043297789ace9d4a698f189c" }],
  ["zahtev-za-odobravanje-besplatne-pravne-pomoci", { type: "template",
    url: "https://www.malocrnice.ls.gov.rs/wp-content/uploads/2025/07/Obrazac-zahteva-BPP_Malo-Crnice.pdf",
    sha256: "3cc2154c0fde397c97efd67ca136073973c0dff5f0612b21555bef43d5b10029" }],
]);

type SafeFetchResult = {
  response: Response;
  finalUrl: URL;
};

function parseIpv4(value: string) {
  const parts = value.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return null;
  }
  return parts;
}

function isPrivateOrReservedIpv4(value: string) {
  const parts = parseIpv4(value);
  if (!parts) return true;
  const [a, b, c] = parts;

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224
  );
}

function isPrivateOrReservedIp(value: string) {
  const normalized = value.toLowerCase().split("%")[0];
  const version = isIP(normalized);

  if (version === 4) return isPrivateOrReservedIpv4(normalized);
  if (version !== 6) return true;

  const mappedIpv4 = normalized.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/)?.[1];
  if (mappedIpv4) return isPrivateOrReservedIpv4(mappedIpv4);

  return (
    normalized === "::" ||
    normalized === "::1" ||
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    /^fe[89ab]/.test(normalized) ||
    normalized.startsWith("ff") ||
    normalized.startsWith("2001:db8:")
  );
}

async function assertSafePublicHttpsUrl(url: URL) {
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) {
    throw new Error("UNSAFE_DOCUMENT_URL");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local")) {
    throw new Error("UNSAFE_DOCUMENT_HOST");
  }

  const literalVersion = isIP(hostname);
  if (literalVersion) {
    if (isPrivateOrReservedIp(hostname)) throw new Error("UNSAFE_DOCUMENT_IP");
    return;
  }

  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => isPrivateOrReservedIp(address))) {
    throw new Error("UNSAFE_DOCUMENT_DNS");
  }
}

async function safeFetch(input: string, init: RequestInit = {}): Promise<SafeFetchResult> {
  let currentUrl = new URL(input);

  for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount += 1) {
    await assertSafePublicHttpsUrl(currentUrl);

    const response = await fetch(currentUrl, {
      ...init,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location || redirectCount === MAX_REDIRECTS) throw new Error("INVALID_DOCUMENT_REDIRECT");
      currentUrl = new URL(location, currentUrl);
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error("TOO_MANY_DOCUMENT_REDIRECTS");
}

function hasPdfSignature(bytes: Uint8Array) {
  const prefix = new TextDecoder("latin1").decode(bytes.slice(0, PDF_PROBE_BYTES));
  return prefix.includes("%PDF-");
}

async function readResponseBytes(response: Response, limit: number, allowTruncation: boolean) {
  if (!response.body) throw new Error("EMPTY_DOCUMENT_RESPONSE");

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value?.length) continue;

      const remaining = limit - total;
      if (value.length > remaining) {
        if (!allowTruncation) throw new Error("DOCUMENT_TOO_LARGE");
        if (remaining > 0) chunks.push(value.slice(0, remaining));
        total = limit;
        await reader.cancel();
        break;
      }

      chunks.push(value);
      total += value.length;
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

async function probeDocumentUrl(url: string) {
  const { response, finalUrl } = await safeFetch(url, {
    headers: {
      Accept: "application/pdf,text/html;q=0.8,*/*;q=0.5",
      Range: `bytes=0-${PDF_PROBE_BYTES - 1}`,
    },
  });

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const contentLength = Number(response.headers.get("content-length") || "0");
  if (!response.ok || (contentLength && contentLength > MAX_LEGAL_DOCUMENT_BYTES)) {
    await response.body?.cancel();
    throw new Error("DOCUMENT_UNAVAILABLE");
  }

  const bytes = await readResponseBytes(response, PDF_PROBE_BYTES, true);
  const pdfByType = /(?:^|;)\s*application\/pdf(?:;|$)/i.test(contentType);
  const pdfBySignature = hasPdfSignature(bytes);

  return {
    contentType,
    finalUrl: finalUrl.href,
    isPdf: pdfByType || pdfBySignature,
    isDocx: /\.docx$/i.test(finalUrl.pathname) && bytes[0] === 80 && bytes[1] === 75 && bytes[2] === 3 && bytes[3] === 4,
    status: response.status,
  };
}

export async function resolveLegalDocumentSource(
  item: Pick<LegalResourceItem, "slug" | "type" | "pdfUrl" | "downloadableUrl" | "officialSourceUrl">
): Promise<LegalDocumentSource> {
  // Reading the catalogue should not depend on six publishers accepting a range probe.
  // A file chosen by an editor always follows the existing attachment path.
  const reviewed = verifiedPdfs.get(item.slug);
  if (!item.pdfUrl && !item.downloadableUrl && reviewed && reviewed.type === item.type && reviewed.url === item.officialSourceUrl) {
    return { kind: "verified-pdf", source: "officialSourceUrl", url: reviewed.url, sha256: reviewed.sha256 };
  }

  const linkedCandidates: Array<{ source: "pdfFile" | "downloadableFile"; url: string }> = [
    { source: "pdfFile", url: item.pdfUrl },
    { source: "downloadableFile", url: item.downloadableUrl },
  ];

  for (const candidate of linkedCandidates) {
    if (!candidate.url) continue;
    try {
      const probe = await probeDocumentUrl(candidate.url);
      if (probe.isPdf) {
        return { kind: "pdf", source: candidate.source, url: probe.finalUrl, contentType: probe.contentType, status: probe.status };
      }
      if (probe.isDocx) {
        return { kind: "docx", source: candidate.source, url: probe.finalUrl, contentType: DOCX_CONTENT_TYPE, status: probe.status };
      }
    } catch {
      // Continue with the next source connected to this same CMS record.
    }
  }

  if (item.officialSourceUrl) {
    try {
      const probe = await probeDocumentUrl(item.officialSourceUrl);
      if (probe.isPdf) {
        return { kind: "pdf", source: "officialSourceUrl", url: probe.finalUrl, contentType: probe.contentType, status: probe.status };
      }
      return {
        kind: "official-page",
        source: "officialSourceUrl",
        url: probe.finalUrl,
        contentType: probe.contentType,
        status: probe.status,
      };
    } catch {
      // The public page is shown only after it passes the same URL and availability checks.
    }
  }

  return { kind: "unavailable", source: null, url: "", contentType: "", status: 0 };
}

export async function fetchLegalPdf(url: string) {
  const { response, finalUrl } = await safeFetch(url, {
    headers: { Accept: "application/pdf,*/*;q=0.5" },
  });

  const contentLength = Number(response.headers.get("content-length") || "0");
  if (!response.ok || (contentLength && contentLength > MAX_LEGAL_DOCUMENT_BYTES)) {
    await response.body?.cancel();
    throw new Error("DOCUMENT_UNAVAILABLE");
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  const bytes = await readResponseBytes(response, MAX_LEGAL_DOCUMENT_BYTES, false);
  if (!hasPdfSignature(bytes)) throw new Error("INVALID_PDF_SIGNATURE");

  return {
    bytes,
    contentType: /application\/pdf/i.test(contentType) ? contentType : "application/pdf",
    finalUrl: finalUrl.href,
  };
}

export async function fetchLegalDocx(url: string) {
  const { response, finalUrl } = await safeFetch(url, {
    headers: { Accept: `${DOCX_CONTENT_TYPE},application/octet-stream;q=0.8` },
  });
  const contentLength = Number(response.headers.get("content-length") || "0");
  if (!response.ok || (contentLength && contentLength > MAX_LEGAL_DOCUMENT_BYTES)) {
    await response.body?.cancel();
    throw new Error("DOCUMENT_UNAVAILABLE");
  }
  const bytes = await readResponseBytes(response, MAX_LEGAL_DOCUMENT_BYTES, false);
  const names = new TextDecoder("latin1").decode(bytes);
  if (!/\.docx$/i.test(finalUrl.pathname) || bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4 ||
      !names.includes("[Content_Types].xml") || !names.includes("word/document.xml") || names.includes("word/vbaProject.bin")) {
    throw new Error("INVALID_DOCX_SIGNATURE");
  }
  return { bytes, contentType: DOCX_CONTENT_TYPE, finalUrl: finalUrl.href };
}

export function sanitizeLegalPdfFilename(value: string) {
  const ascii = value
    .replace(/\.pdf$/i, "")
    .replace(/[đĐ]/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);

  return `${ascii || "pravni-resurs"}.pdf`;
}

export function sanitizeLegalDocxFilename(value: string) {
  return sanitizeLegalPdfFilename(value.replace(/\.docx$/i, "")).replace(/\.pdf$/, ".docx");
}
