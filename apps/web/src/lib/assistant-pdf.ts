import { unstable_cache } from "next/cache";
import { extractText, getDocumentProxy } from "unpdf";

import { fetchLegalPdf } from "@/lib/legal-document-source";

const MAX_ASSISTANT_PDF_BYTES = 6 * 1024 * 1024;
const MAX_ASSISTANT_PDF_PAGES = 90;
const PDF_TEXT_LIMIT = 350_000;

async function extractPublicPdfText(url: string) {
  const { bytes } = await fetchLegalPdf(url);
  if (bytes.length > MAX_ASSISTANT_PDF_BYTES) return "";
  const pdf = await getDocumentProxy(bytes, {
    disableFontFace: true,
    maxImageSize: 8_000_000,
    useWasm: false,
    enableXfa: false,
    useWorkerFetch: false,
  });
  try {
    if (pdf.isPureXfa || pdf.numPages > MAX_ASSISTANT_PDF_PAGES) return "";
    const { text } = await extractText(pdf, { mergePages: true });
    const normalized = typeof text === "string" ? text.trim() : "";
    // Dynamic forms may expose a generic Adobe Reader message in place of any form text.
    if (normalized.length < 60 || /please wait.{0,90}if this message is not eventually replaced/is.test(normalized)) return "";
    return normalized.slice(0, PDF_TEXT_LIMIT);
  } finally {
    await pdf.loadingTask.destroy();
  }
}

export async function readAssistantPdf(url: string, revision: string) {
  const read = unstable_cache(() => extractPublicPdfText(url), ["kompas-public-pdf-v1", url, revision], { revalidate: 3_600 });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([read().catch(() => ""), new Promise<string>((resolve) => {
      timer = setTimeout(() => resolve(""), 4_000);
    })]);
  } finally {
    clearTimeout(timer);
  }
}
