"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import type { Lang } from "@/lib/i18n";
import type { HumanRightsCopy } from "@/lib/human-rights";
import type { LegalCatalogueCopy } from "@/lib/legal-catalogue-copy";
import {
  LEGAL_FACETS, legalCatalogueHref, legalCatalogueQuery, readLegalCatalogueState,
  type LegalCatalogueResult, type LegalCatalogueState, type LegalFacet,
} from "@/lib/legal-catalogue";
import styles from "./legal-catalogue.module.css";

type Copy = Pick<HumanRightsCopy, "searchResourcesLabel" | "searchResourcesPlaceholder" | "resourceTypeLabel" | "legalAreaLabel" |
  "frameworkLabel" | "connectedRightsLabel" | "allTypesLabel" | "allAreasLabel" | "allFrameworksLabel" | "allRightsLabel" |
  "clearFiltersLabel" | "openResourceLabel" | "noResultsTitle" | "noResultsCopy">;
type RequestOptions = {
  changed?: LegalFacet; delay?: boolean; history?: "push" | "replace" | "none"; focusResults?: boolean;
};

function fill(template: string, values: Record<string, number>) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
}

function shouldHandle(event: MouseEvent<HTMLAnchorElement>) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

export function LegalCatalogue({ lang, initial, copy, catalogueCopy, documents, disclaimer, notice }: {
  lang: Lang; initial: LegalCatalogueResult; copy: Copy; catalogueCopy: LegalCatalogueCopy;
  documents: string; disclaimer: string; notice: string;
}) {
  const [expanded,setExpanded] = useState(false);
  const composing = useRef(false);
  const editing = useRef(false);
  const [data, setData] = useState(initial);
  const [controls, setControls] = useState<LegalCatalogueState>({ ...initial.filters, page: initial.page });
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentControls = useRef(controls);
  const retryOptions = useRef<RequestOptions>({});
  const resultStart = useRef<HTMLDivElement>(null);
  const fieldLabels: Record<LegalFacet | "q", string> = {
    q: copy.searchResourcesLabel, type: copy.resourceTypeLabel, area: copy.legalAreaLabel,
    framework: copy.frameworkLabel, right: copy.connectedRightsLabel,
  };
  const allLabels: Record<LegalFacet, string> = {
    type: copy.allTypesLabel, area: copy.allAreasLabel, framework: copy.allFrameworksLabel, right: copy.allRightsLabel,
  };

  const request = useCallback((next: LegalCatalogueState, options: RequestOptions = {}) => {
    // A typing session creates a single history entry, including spaced multi-word queries.
    if (!options.delay && !options.history) editing.current = false;
    if (options.history === "none") editing.current = false;
    const requestId = ++sequence.current;
    controller.current?.abort();
    if (debounce.current) clearTimeout(debounce.current);
    currentControls.current = next;
    retryOptions.current = { ...options, delay: false };
    setControls(next);
    setPending(true);
    setFailed(false);
    const run = async () => {
      const abortController = new AbortController();
      controller.current = abortController;
      const query = new URLSearchParams(legalCatalogueQuery(next));
      query.set("lang", lang);
      if (options.changed) query.set("changed", options.changed);
      try {
        const response = await fetch(`/api/legal-catalogue?${query}`, { signal: abortController.signal, cache: "no-store" });
        if (!response.ok) throw new Error("Catalogue unavailable");
        const result = await response.json() as LegalCatalogueResult;
        if (requestId !== sequence.current || abortController.signal.aborted) return;
        const normalized = { ...result.filters, page: result.page };
        // Normalize the applied query/URL, but keep the user's current editing
        // whitespace. A debounce pause after a word must not eat its separator.
        const nextControls = { ...normalized, q: next.q };
        setData(result);
        setControls(nextControls);
        currentControls.current = nextControls;
        const href = legalCatalogueHref(lang, normalized);
        const currentHref = window.location.pathname + window.location.search;
        if (href !== currentHref) {
          if (options.history === "none" || options.history === "replace") window.history.replaceState(null, "", href);
          else window.history.pushState(null, "", href);
        }
        editing.current = Boolean(options.delay || options.history === "replace");
        if (options.focusResults) {
          resultStart.current?.focus({ preventScroll: true });
          resultStart.current?.scrollIntoView({ block: "start", behavior: "instant" });
        }
      } catch (error) {
        if (requestId === sequence.current && !abortController.signal.aborted) setFailed(true);
      } finally {
        if (requestId === sequence.current) setPending(false);
      }
    };
    if (options.delay) debounce.current = setTimeout(run, 320);
    else void run();
  }, [lang]);

  useEffect(() => {
    const initialControls = { ...initial.filters, page: initial.page };
    setData(initial);
    setControls(initialControls);
    currentControls.current = initialControls;
    setPending(false);
    setFailed(false);
    const normalizedHref = legalCatalogueHref(lang, initialControls);
    if (window.location.pathname + window.location.search !== normalizedHref) window.history.replaceState(null, "", normalizedHref);
    const onPopState = () => request(readLegalCatalogueState(new URLSearchParams(window.location.search)), { history: "none" });
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      // Invalidate even a response that has already passed the network abort step.
      sequence.current += 1;
      controller.current?.abort();
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [initial, lang, request]);

  function changeFilter(key: LegalFacet | "q", value: string) {
    const next = { ...currentControls.current, [key]: value, page: 1 };
    if (key === "q" && composing.current) {
      ++sequence.current;
      controller.current?.abort();
      if (debounce.current) clearTimeout(debounce.current);
      currentControls.current = next;
      setControls(next);
      setPending(false);
      return;
    }
    request(next, { changed: key === "q" ? undefined : key, delay: key === "q",
      history: key === "q" && editing.current ? "replace" : "push" });
  }

  function follow(event: MouseEvent<HTMLAnchorElement>, next: LegalCatalogueState, focusResults = false) {
    if (!shouldHandle(event)) return;
    event.preventDefault();
    request(next, { focusResults });
  }

  function followPage(event: MouseEvent<HTMLAnchorElement>, page: number) {
    if (!shouldHandle(event)) return;
    // These links describe the last settled result set. Let the latest search
    // or facet request settle before navigating it, without losing that intent.
    if (pending) { event.preventDefault(); return; }
    follow(event, { ...currentControls.current, page }, true);
  }

  function removeFilter(event: MouseEvent<HTMLAnchorElement>, key: LegalFacet | "q") {
    follow(event, { ...currentControls.current, [key]: "", page: 1 });
  }

  const appliedState = { ...data.filters, page: data.page };
  const visiblePages = [...new Set([1, data.pageCount, data.page - 2, data.page - 1, data.page, data.page + 1, data.page + 2])]
    .filter((page) => page >= 1 && page <= data.pageCount).sort((left, right) => left - right);

  const [search,all,filters] = {
    sr:["Pretraži","Sve","Filteri"],en:["Search","All","Filters"],tr:["Ara","Tümü","Filtreler"],
    fr:["Rechercher","Tous","Filtres"],de:["Suchen","Alle","Filter"],es:["Buscar","Todos","Filtros"],
    el:["Αναζήτηση","Όλα","Φίλτρα"],ar:["ابحث","الكل","المرشحات"]
  }[lang];
  const count = LEGAL_FACETS.filter(key=>controls[key]).length;
  const choices = [{value:"", label:all, count:data.facets.type.reduce((n,item)=>n+item.count,0)},...data.facets.type];
  return (
    <div id="documents" className={styles.catalogue}>
      <form id="catalogue-search" action={`/${lang}/pravni-kompas`} method="get" className={styles.form}
        onSubmit={event => { event.preventDefault(); if (!composing.current) request({ ...currentControls.current, page: 1 }); }}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>
        </svg>
        <input type="search" name="q" value={controls.q} maxLength={200} placeholder={copy.searchResourcesPlaceholder}
          aria-label={copy.searchResourcesLabel} aria-controls="legal-items"
          onCompositionStart={()=>{composing.current=true;}}
          onCompositionEnd={event=>{composing.current=false;changeFilter("q",event.currentTarget.value);}}
          onChange={(event) => changeFilter("q", event.target.value)} />
        <button type="submit" aria-label={copy.searchResourcesLabel}><span>{search}</span> {lang==="ar"?"←":"→"}</button>
      </form>
      <div className={styles.summary} aria-live="polite" aria-atomic="true">
        <strong>{fill(catalogueCopy.results, { total: data.total })}</strong>
        <span>{fill(catalogueCopy.range, { from: data.from, to: data.to, total: data.total })}</span>
      </div>
      <div className={styles.status} aria-live="polite" aria-atomic="true">
        {data.cleared.length > 0 && <p>{catalogueCopy.cleared} {data.cleared.map((facet) => fieldLabels[facet]).join(", ")}</p>}
        {pending ? <p>{catalogueCopy.loading}</p> : failed ? <p role="alert">{catalogueCopy.error} <button type="button" className={styles.retry}
          onClick={() => request(currentControls.current, retryOptions.current)}>{catalogueCopy.retry}</button></p> : null}
      </div>


      <div className={styles.notice}><span title={notice} aria-label={notice}>ⓘ</span>{disclaimer}</div>
      <div className={styles.tabs} role="group" aria-label={copy.resourceTypeLabel}>
        {choices.map(option=><button key={option.value} type="button" aria-pressed={controls.type===option.value}
          onClick={()=>changeFilter("type",option.value)}>{option.label} <sup>{option.count}</sup></button>)}
      </div>
      {data.active.length > 0 && <div className={styles.active} aria-label={catalogueCopy.active}>
        <span className={styles.activeLabel}>{catalogueCopy.active}</span>
        {data.active.map((filter) => {
          const next = { ...appliedState, [filter.key]: "", page: 1 };
          return <a href={legalCatalogueHref(lang, next)} key={filter.key} className={styles.chip}
            aria-label={`${catalogueCopy.remove}: ${fieldLabels[filter.key]} — ${filter.label}`}
            onClick={(event) => removeFilter(event, filter.key)}><span>{fieldLabels[filter.key]}: {filter.label}</span><span aria-hidden="true">×</span></a>;
        })}
      </div>}


      <div className={styles.columns}>
        <aside>
          <button className={styles.toggle} type="button" aria-expanded={expanded} aria-controls="catalogue-fields"
            onClick={()=>setExpanded(value=>!value)}>{filters} ({count}) <span>{expanded?"−":"+"}</span></button>
          <h2>☷　{filters}</h2>
          <div id="catalogue-fields" className={styles.filters} data-open={expanded}>
          {LEGAL_FACETS.map((facet) => (
            <label key={facet}>
              <span>{fieldLabels[facet]}</span>
              <select name={facet} value={controls[facet]} form="catalogue-search"
                onChange={(event) => changeFilter(facet, event.target.value)}>
                <option value="">{allLabels[facet]}</option>
                {data.facets[facet].map((option) => <option key={option.value} value={option.value}>{option.label} ({option.count})</option>)}
              </select>
            </label>
          ))}

          </div>
          {(data.active.length > 0 || ["q", ...LEGAL_FACETS].some((key) => controls[key])) && <a href={`/${lang}/pravni-kompas`} className={styles.clear}
            onClick={(event) => follow(event, { q: "", type: "", area: "", framework: "", right: "", page: 1 })}>{copy.clearFiltersLabel}</a>}

        </aside>
        <div id="legal-items" ref={resultStart} tabIndex={-1} className={styles.results}>
          <h2>{documents} <sup>{data.total}</sup></h2>
          <div aria-busy={pending}>
            {data.items.length ? data.items.map((resource,i) => <article key={resource.slug} className={styles.card}>
              <span aria-hidden="true">{String(data.from+i).padStart(2,"0")}</span>
              <div>
                <h3><a href={resource.href}>{resource.title}</a></h3>
                {resource.areaLabel && <span>{resource.areaLabel}</span>}
                {resource.shortDescription && <p>{resource.shortDescription}</p>}
              </div>
              <span data-legal-type={resource.resourceType}>{resource.typeLabel}</span>
              <span>{resource.frameworkLabel}</span>
              <a href={resource.href} aria-label={copy.openResourceLabel + " · " + resource.title}>{lang==="ar"?"↖":"↗"}</a>
            </article>) : <div><h3>{copy.noResultsTitle}</h3><p>{copy.noResultsCopy}</p></div>}
          </div>
      <nav className={styles.pagination} aria-label={catalogueCopy.pagination}>
        <p>{fill(catalogueCopy.page, { page: data.page, pages: data.pageCount })}</p>
        <div className={styles.pageLinks}>
          {data.page > 1 && <a rel="prev" aria-disabled={pending || undefined} href={legalCatalogueHref(lang, { ...appliedState, page: data.page - 1 })}
            onClick={(event) => followPage(event, data.page - 1)}>{catalogueCopy.previous}</a>}
          {visiblePages.map((page, index) => <span key={page} className={styles.pageSlot}>
            {index > 0 && page - visiblePages[index - 1] > 1 && <span aria-hidden="true">…</span>}
            <a className={styles.pageLink} aria-current={page === data.page ? "page" : undefined} aria-disabled={pending || undefined} href={legalCatalogueHref(lang, { ...appliedState, page })}
              aria-label={fill(catalogueCopy.page, { page, pages: data.pageCount })}
              onClick={(event) => followPage(event, page)}>{page}</a>
          </span>)}
          {data.page < data.pageCount && <a rel="next" aria-disabled={pending || undefined} href={legalCatalogueHref(lang, { ...appliedState, page: data.page + 1 })}
            onClick={(event) => followPage(event, data.page + 1)}>{catalogueCopy.next}</a>}
        </div>
      </nav>
        </div>
      </div>
    </div>
  );
}
