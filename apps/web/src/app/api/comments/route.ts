import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { publicComment, readComments } from "@/lib/comment-threads";
import {
  checkRateLimit, COMMENT_CONTENT_MAX_LENGTH, COMMENT_CONTENT_MIN_LENGTH, COMMENT_EMAIL_MAX_LENGTH,
  COMMENT_NAME_MAX_LENGTH, sanitizeEmailInput, sanitizeLangInput, sanitizePathInput, sanitizeSlugInput,
  sanitizeTextInput,
} from "@/lib/security";

const STRAPI_URL = (
  process.env.STRAPI_URL || process.env.NEXT_PUBLIC_STRAPI_URL ||
  (process.env.NODE_ENV === "development" ? "http://localhost:1337" : "")
).replace(/\/$/, "");

const positiveId = (value: unknown) => /^[1-9]\d*$/.test(String(value)) && Number.isSafeInteger(Number(value)) ? Number(value) : null;

export async function GET(req: Request) {
  const query = new URL(req.url).searchParams;
  const id = positiveId(query.get("article"));
  if (!id) return NextResponse.json({ error: "invalid" }, { status: 400 });
  const result = await readComments(id, sanitizeLangInput(query.get("lang")), positiveId(query.get("page")) || 1, true);
  return NextResponse.json(result, { status: result ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const limit = checkRateLimit(req, { bucket: "api-comments", max: 8, windowMs: 10 * 60_000 });
  const form = await req.formData();
  const slug = sanitizeSlugInput(form.get("slug"));
  const lang = sanitizeLangInput(form.get("lang"));
  const authorName = sanitizeTextInput(form.get("authorName"), COMMENT_NAME_MAX_LENGTH);
  const rawEmail = sanitizeTextInput(form.get("authorEmail"), COMMENT_EMAIL_MAX_LENGTH);
  const authorEmail = rawEmail ? sanitizeEmailInput(rawEmail) : "";
  const content = sanitizeTextInput(form.get("content"), COMMENT_CONTENT_MAX_LENGTH, { allowNewlines: true });
  const parent = positiveId(form.get("parent"));
  const report = positiveId(form.get("report"));
  const wantsJSON = req.headers.get("accept")?.includes("application/json");
  const reply = (body: Record<string, unknown>, status = 200) => {
    if (wantsJSON) return NextResponse.json(body, { status });
    const origin = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
    const path = sanitizePathInput(form.get("returnTo"), slug ? `/${lang}/a/${slug}#comments` : "/" + lang);
    return NextResponse.redirect(origin + path, 303);
  };
  if (form.get("website")) return reply({ status: "pending" });
  if (!limit.allowed) return reply({ error: "limit" }, 429);
  if (!slug || (form.has("parent") && !parent) || (form.has("report") && !report) ||
    (!report && content.length < COMMENT_CONTENT_MIN_LENGTH) || (rawEmail && !authorEmail)) return reply({ error: "invalid" }, 400);
  if (!STRAPI_URL) return reply({ error: "unavailable" }, 503);

  try {
    const lookup = await fetch(`${STRAPI_URL}/api/articles?filters[slug][$eq]=${encodeURIComponent(slug)}&filters[publishedAt][$notNull]=true&fields[0]=slug`, {
      cache: "no-store", signal: AbortSignal.timeout(12000),
    });
    if (!lookup.ok) return reply({ error: "unavailable" }, 503);
    const article = positiveId((await lookup.json())?.data?.[0]?.id);
    if (!article) return reply({ error: "missing" }, 404);
    const action = report ? "/" + report + "/report" : "";
    const data = report ? { article, language: lang } : {
      article, language: lang, content, authorName: authorName || undefined, authorEmail: authorEmail || undefined, parent,
    };
    const response = await fetch(`${STRAPI_URL}/api/comments${action}`, {
      method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ data }), cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return reply({ error: response.status === 429 ? "limit" : response.status < 500 ? "invalid" : "unavailable" }, response.status);
    if (report) return reply({ status: "reported" });
    const result = await response.json();
    const pending = result?.meta?.status === "pending" || result?.data?.status === "pending";
    if (pending) return reply({ status: "pending" });
    if (!positiveId(result?.data?.id)) return reply({ error: "unavailable" }, 503);
    revalidateTag("avangarda-cms:comments");
    return reply({ status: "approved", comment: publicComment(result.data) });
  } catch { return reply({ error: "unavailable" }, 503); }
}
