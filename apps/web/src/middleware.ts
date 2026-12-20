import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  LANGUAGE_COOKIE_NAME,
  defaultLang,
  isLang,
  resolvePreferredLanguageFromBrowser,
} from "@/lib/i18n";
import { applySecurityHeaders } from "@/lib/security";
import { canonicalAuthorSlug } from "@/lib/author-aliases";

function getRequestedBrowserLanguages(request: NextRequest) {
  const header = request.headers.get("accept-language");
  if (!header) return [];

  return header
    .split(",")
    .map((value, index) => {
      const [language, ...parameters] = value.split(";");
      const qualityParameter = parameters.find((parameter) => parameter.trim().startsWith("q="));
      const quality = qualityParameter ? Number.parseFloat(qualityParameter.split("=")[1] || "0") : 1;

      return {
        language: language?.trim() || "",
        quality: Number.isFinite(quality) ? quality : 0,
        index,
      };
    })
    .filter((entry) => entry.language && entry.quality > 0)
    .sort((left, right) => right.quality - left.quality || left.index - right.index)
    .map((entry) => entry.language);
}

function resolveRequestLanguage(request: NextRequest) {
  const queryLang = request.nextUrl.searchParams.get("lang");
  if (isLang(queryLang)) {
    return queryLang;
  }

  const storedLang = request.cookies.get(LANGUAGE_COOKIE_NAME)?.value;
  if (isLang(storedLang)) {
    return storedLang;
  }

  const browserLang = resolvePreferredLanguageFromBrowser(getRequestedBrowserLanguages(request));
  if (browserLang) {
    return browserLang;
  }

  return defaultLang;
}

function resolvePrefixedPath(pathname: string) {
  const segments = pathname.split("/").filter(Boolean);
  const candidate = segments[0];

  if (!isLang(candidate)) {
    return null;
  }

  const internalPathname = segments.length > 1 ? `/${segments.slice(1).join("/")}` : "/";
  return { lang: candidate, internalPathname };
}

function annotateResolvedLanguage(response: NextResponse, lang: ReturnType<typeof resolveRequestLanguage>) {
  response.headers.set("x-avangarda-lang", lang);
  return response;
}

function isNativeLocalizedRoute(pathname: string) {
  return pathname === "/" || pathname === "/provera-cinjenica" || /^\/(?:a|people|topic|section|provera-cinjenica)\/[^/]+$/.test(pathname);
}

// Only public pages have a language prefix. Leave files and unknown paths alone.
const legacyPage = /^\/(?:about|archive|author|contact|contribute|cookie-policy|dokumentarci|editorial-principle|front|galerije|help|impresum|interaktivno|kontra|ljudska-prava|mapa|o-nama|odjek|people|podrzi|pravni-kompas|privacy-policy|search|sistem|teren|terms-of-use|tisina|topics|vesti)(?:\/|$)/;

// Old public links whose published Strapi records use different slugs.
const movedPages = new Map([
  ["/a/mi-pripadamo-prirodi", "/a/mi-pripadamo-prirodi."],
  ["/topic/ekologija", "/topic/topic-1"],
  ["/topic/rad-i-ekonomija", "/topic/topic-3"],
  ["/topic/identitet", "/topic/topic-5"],
  ["/topic/drustvo", "/topic/topic-7"],
]);

function canonicalPage(pathname: string) {
  const author = pathname.match(/^\/author\/([^/]+)\/?$/);
  if (author) return "/author/" + canonicalAuthorSlug(author[1]);
  return movedPages.get(pathname) ?? pathname;
}

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === "/api" || request.nextUrl.pathname.startsWith("/api/")) {
    return applySecurityHeaders(NextResponse.next());
  }

  const prefixedPath = resolvePrefixedPath(request.nextUrl.pathname);
  const resolvedLang = prefixedPath?.lang ?? resolveRequestLanguage(request);
  const url = request.nextUrl.clone();
  const requestHeaders = new Headers(request.headers);

  const page = prefixedPath?.internalPathname ?? url.pathname;
  const target = canonicalPage(page);
  const queryLang = url.searchParams.get("lang");
  const publicPage = isNativeLocalizedRoute(page) || legacyPage.test(page);
  // A proxy can pass a localized rewrite back through this middleware. Its
  // internal path and language already correspond to the visible public URL.
  const rewritten = !prefixedPath && isLang(queryLang) && legacyPage.test(page) &&
    request.headers.get("x-avangarda-pathname") === page && request.headers.get("x-avangarda-lang") === queryLang;
  if (publicPage && !rewritten && (!prefixedPath || target !== page || isLang(queryLang))) {
    const negotiate = !prefixedPath && !isLang(queryLang);
    const personalized = negotiate && (isLang(request.cookies.get(LANGUAGE_COOKIE_NAME)?.value) ||
      Boolean(resolvePreferredLanguageFromBrowser(getRequestedBrowserLanguages(request))));
    url.pathname = "/" + resolvedLang + (target === "/" ? "" : target);
    url.searchParams.delete("lang");
    const response = annotateResolvedLanguage(NextResponse.redirect(url, personalized ? 307 : 308), resolvedLang);
    if (negotiate) {
      response.headers.append("Vary", "Accept-Language, Cookie");
      response.headers.set("Cache-Control", "private, no-store");
    }
    response.headers.set("x-avangarda-pathname", target);
    return applySecurityHeaders(response);
  }

  if (prefixedPath) {
    if (isNativeLocalizedRoute(prefixedPath.internalPathname)) {
      const response = annotateResolvedLanguage(NextResponse.next(), prefixedPath.lang);
      response.headers.set("x-avangarda-pathname", prefixedPath.internalPathname);
      return applySecurityHeaders(response);
    }

    url.pathname = prefixedPath.internalPathname;
    url.searchParams.set("lang", prefixedPath.lang);
    requestHeaders.set("x-avangarda-lang", prefixedPath.lang);
    requestHeaders.set("x-avangarda-pathname", prefixedPath.internalPathname);

    const response = annotateResolvedLanguage(
      NextResponse.rewrite(url, { request: { headers: requestHeaders } }),
      prefixedPath.lang
    );
    response.headers.set("x-avangarda-pathname", prefixedPath.internalPathname);
    return applySecurityHeaders(response);
  }

  const needsRewrite = !isLang(queryLang);

  requestHeaders.set("x-avangarda-lang", resolvedLang);
  requestHeaders.set("x-avangarda-pathname", request.nextUrl.pathname);

  if (needsRewrite) {
    url.searchParams.set("lang", resolvedLang);
  }

  const response = needsRewrite
    ? NextResponse.rewrite(url, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  annotateResolvedLanguage(response, resolvedLang);
  if (!isLang(queryLang)) {
    response.headers.append("Vary", "Accept-Language, Cookie");
  }
  response.headers.set("x-avangarda-pathname", request.nextUrl.pathname);
  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next(?:/|$)|favicon\\.ico$|site\\.webmanifest$|robots\\.txt$|sitemap\\.xml$|.*\\.(?:avif|css|gif|ico|jpe?g|js|json|map|png|svg|webp|woff2?|ttf|pdf|xml|txt)$).*)",
  ],
};
