import { withLang, type Lang } from "./i18n";

export type ArticleCta = { label?: string; url?: string } & Partial<Record<`label_${Lang}`, string>>;

export function resolveArticleCta(cta: ArticleCta | null | undefined, lang: Lang) {
  if (!cta || typeof cta.url !== "string") return null;
  const choice = lang === "sr" ? cta.label : cta[`label_${lang}`];
  const label = (typeof choice === "string" && choice.trim()) || (typeof cta.label === "string" && cta.label.trim());
  const raw = cta.url.trim();
  if (!label || !raw || /[\\\u0000-\u001f\u007f]/.test(raw) || raw.startsWith("//")) return null;
  const relative = raw.startsWith("/");
  if (!relative && !/^https?:\/\//i.test(raw)) return null;
  try {
    const url = new URL(raw, "https://avangarda.media");
    if (url.username || url.password || url.pathname.startsWith("//")) return null;
    const internal = relative || ["https://avangarda.media", "https://www.avangarda.media"].includes(url.origin);
    const path = url.pathname + url.search + url.hash;
    const first = url.pathname.split("/")[1];
    const localPage = !["api", "_next", "uploads", ".well-known"].includes(first) && !/\.[a-z0-9]{1,8}$/i.test(url.pathname);
    return { label, href: internal ? (localPage ? withLang(path, lang) : path) : url.href };
  } catch { return null; }
}
