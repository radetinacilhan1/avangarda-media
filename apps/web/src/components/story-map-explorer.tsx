"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type Lang, getLanguageDirection } from "@/lib/i18n";
import { type StoryMapData, type StoryMapEntry as Entry, type StoryMapLocationGroup as Group,
  type getStoryMapCopy, getStoryMapCountLabel } from "@/lib/story-map";
import { mapLabels } from "@/lib/story-map-copy";
import { isStoryMapFigure, summarizeMapStories, uniqueMapStories, type StoryMapFigure, type StoryMapAuthor } from "@/lib/story-map-markers";
import { EditorialPhoto } from "./editorial-photo";
import { useHomeVideo } from "./home-video";
import { StoryMapLeafletMap, type MapControl, type Camera } from "./story-map-leaflet-map";
import { StoryMapAuthorDialog, StoryMapFilterDialog } from "./story-map-author-dialog";
import { Icon } from "./story-map-art";
import { activateStoryMapSheet } from "./story-map-sheet-accessibility";
import styles from "./story-map-explorer.module.css";

type Props = {
  lang: Lang;
  copy: ReturnType<typeof getStoryMapCopy>;
  data: StoryMapData;
  initialQuery: string;
  initialSection: string;
  initialTopic: string;
  initialLocation: string;
  initialContentType: string;
  initialAuthor: string;
};

type Panel = "places" | "cluster" | "place" | "story" | "";
type View = {panel: Panel; location?: string; story?: string; cluster?: string[]};
type Snapshot = {view: View; filter: typeof clear; camera?: Camera; width?: number; focus?: string; scroll: number; expanded: boolean};
const empty: string[] = [];
const clear = {q:"",section:"",topic:"",type:"",author:""};
const preferenceKey = "avangarda.map.character.";
function normalize(text:string) {
  return text.toLowerCase().replace(/đ/g,"dj").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
}

function Preview({entry, lang}: {entry:Entry; lang:Lang}) {
  const video = useHomeVideo(entry.videoUrl, lang, entry.title, Number(entry.id.split("-").at(-1)) || 0, entry.imageUrl);
  return <>
    {(video.poster || entry.videoUrl) && <div className={styles.media} ref={video.posterHost}>
      {video.poster && <EditorialPhoto src={video.poster} alt={entry.imageAlt || ""} onError={video.onPosterError}/>}
      {video.frame}
    </div>}
    <div className={styles.meta}>
      <small>{entry.sectionLabel}</small>
      {entry.date && <time>{entry.date}</time>}
    </div>
    <h3>{entry.title}</h3>
    {entry.authors.length ? <div className={styles.byline}>
      {entry.authors.map(author=><span key={author.id}>
        {author.photoUrl && <EditorialPhoto src={author.photoUrl} width={36} height={36} alt=""/>}
        <bdi>{author.name}</bdi>
      </span>)}
    </div> : entry.author && <strong>{entry.author}</strong>}
    {entry.intro && <p>{entry.intro}</p>}
    {video.trigger && <div className={styles.video}>{video.trigger}</div>}
    <a className={styles.action} href={entry.href}>{mapLabels(lang)[entry.type]} <Icon name="go"/></a>
  </>;
}

export function StoryMapExplorer({lang,copy,data,initialQuery,initialLocation,initialSection,initialTopic,initialContentType,initialAuthor}:Props) {
  const ui = mapLabels(lang);
  const rtl = getLanguageDirection(lang)==="rtl";
  const root = useRef<HTMLElement>(null);
  const panel = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const controls = useRef<MapControl | null>(null);
  const stack = useRef<Snapshot[]>([]);
  const [full,setFull] = useState(false);
  const [expanded,setExpanded] = useState(false);
  const [filter,setFilter] = useState({q:initialQuery,section:initialSection,topic:initialTopic,author:initialAuthor,
    type:["article","gallery","documentary"].includes(initialContentType)?initialContentType:""});
  const [view,setView] = useState<View>(() => {
    const place = initialLocation && data.groups.find(g=>g.locationSlugs.includes(initialLocation));
    return place ? {panel:"place",location:place.slug} : {panel:initialQuery?"places":""};
  });
  const [sort,setSort] = useState<"alpha"|"count">("count");
  const [choices,setChoices] = useState<Record<string,StoryMapFigure>>({});
  const filtered = Object.values(filter).some(Boolean);
  const authors = useMemo(()=>summarizeMapStories(data.groups.flatMap(g=>g.entries)).authors, [data]);
  const [personId,setPersonId] = useState(initialAuthor);
  const [dialog,setDialog] = useState<"authors" | "filters" | null>(null);
  const [fitRevision,setFitRevision] = useState(initialAuthor ? 1 : 0);

  useEffect(()=>{
    const saved: Record<string,StoryMapFigure> = {};
    try {
      for (const author of authors) {
        const value = localStorage.getItem(preferenceKey+author.id);
        if (isStoryMapFigure(value)) saved[author.id]=value;
      }
    } catch { /* Storage may be unavailable in private browsing. */ }
    setChoices(saved);
  },[authors]);

  const groups = useMemo(()=>{
    const q = normalize(filter.q);
    return data.groups.flatMap(group=>{
      const matched = !q || normalize([group.name,group.canonicalName,group.country,group.region].join(" ")).includes(q);
      const entries = group.entries.filter(entry=>
        (!filter.section || entry.sectionKey===filter.section) &&
        (!filter.topic || entry.topicSlugs.includes(filter.topic)) &&
        (!filter.type || filter.type===entry.type) &&
        (!filter.author || entry.authors.some(a=>a.id===filter.author)) &&
        (matched || normalize([entry.title,entry.author,...entry.topics].join(" ")).includes(q)));
      return entries.length ? [{...group,entries,...summarizeMapStories(entries)}] : [];
    });
  },[data,filter]);
  const stories = useMemo(()=>uniqueMapStories(groups.flatMap(g=>g.entries))
    .sort((a,b)=>(b.publishedAt||"").localeCompare(a.publishedAt||"")), [groups]);
  const places = useMemo(()=>groups.filter(g=> !view.cluster || view.cluster.includes(g.slug))
    .sort((a,b)=>(sort==="count" && b.totalCount-a.totalCount) || a.name.localeCompare(b.name,lang)),[groups,sort,view.cluster,lang]);
  const summary = useMemo(()=>summarizeMapStories(places.flatMap(g=>g.entries)),[places]);
  const place = groups.find(g=>g.slug===view.location);
  const current = place?.entries.find(e=>e.id===view.story);
  const featured = stories.find(e=>e.imageUrl) || stories[0];
  const featuredPlace = featured && groups.find(g=>g.entries.some(e=>e.id===featured.id));
  const active = place || featuredPlace;
  const author = (current || (place ? place.entries[0] : featured))?.authors.find(a=>a.id===filter.author)
    || (current || (place ? place.entries[0] : featured))?.authors[0];
  const figureFor = (a?: StoryMapAuthor) => a ? choices[a.id] || a.figure || "reporter" : "none";
  const isStory = view.panel==="story";
  const details = isStory || view.panel==="place";
  const total = isStory ? place?.entries.length || 0 : places.length;
  const index = isStory ? place?.entries.findIndex(e=>e.id===view.story) ?? -1 : places.findIndex(p=>p.slug===view.location);
  const label = details ? place?.name || ui.empty : view.panel==="cluster" ? ui.choosePlace : ui.places;
  const heading = copy.label.split(" ");
  const last = heading.pop();

  useEffect(()=>{
    // Keep shareable filters without a Server Component request on every keystroke.
    const url = new URL(window.location.href);
    for (const [key,value] of Object.entries({...filter,location:view.location || ""})) {
      if (value) url.searchParams.set(key,value); else url.searchParams.delete(key);
    }
    if (url.href!==location.href) window.history.replaceState(null,"",url.href);
  }, [filter,view.location]);

  useEffect(()=>{
    // A phone keyboard can shrink the visual viewport without changing dvh.
    const viewport = window.visualViewport;
    const screen = root.current?.closest<HTMLElement>("."+styles.screen);
    const size = () => {
      if (viewport?.scale===1) screen?.style.setProperty("--viewport",viewport.height+"px");
      else screen?.style.removeProperty("--viewport");
    };
    const wide = window.matchMedia("(min-width:741px)");
    const orient = () => { if (wide.matches) setExpanded(false); };
    size();
    wide.addEventListener("change",orient);
    viewport?.addEventListener("resize",size);
    return ()=>{
      wide.removeEventListener("change",orient);
      viewport?.removeEventListener("resize",size);
    };
  },[]);

  useEffect(()=>{
    if (!expanded || !panel.current || !close.current) return;
    return activateStoryMapSheet(panel.current,close.current,()=>setExpanded(false));
  },[expanded]);

  function snapshot(): Snapshot {
    const node = document.activeElement;
    const focus = node instanceof HTMLElement ? node.dataset.focus || node.dataset.mapPin : undefined;
    return {view, filter, camera:controls.current?.capture(),width:root.current?.clientWidth,focus,scroll:panel.current?.scrollTop || 0,expanded};
  }
  function restore(all=false) {
    const origin = stack.current.find(snapshot=>snapshot.view.panel==="story");
    const previous = all ? stack.current[0] : stack.current.pop();
    if (all) stack.current=[];
    if (all && origin) setFilter(origin.filter);
    else if (previous?.view.panel==="story") setFilter(previous.filter);
    const targetView = !all && previous ? previous.view : {panel:"" as const};
    setView(targetView);
    setExpanded(!all && !!previous?.expanded && matchMedia("(max-width:740px)").matches);
    requestAnimationFrame(()=>{
      // A camera captured on a wide display can put all pins offscreen in portrait.
      if (previous?.camera && previous.width===root.current?.clientWidth) controls.current?.restore(previous.camera);
      else if (!targetView.panel) {
        if (filtered) controls.current?.results();
        else controls.current?.overview();
      }
      if (panel.current) panel.current.scrollTop=previous?.scroll || 0;
      // Leaflet's zoomend can rebuild a cluster after React has restored the
      // panel. Wait for its button, without interrupting a new user action.
      const start = document.activeElement;
      let attempts = 0;
      requestAnimationFrame(function refocus() {
        if (!root.current || (document.activeElement!==start && document.activeElement!==document.body)) return;
        const target=Array.from(root.current?.querySelectorAll<HTMLElement>("[data-focus],[data-map-pin]") || [])
          .find(n=>previous?.focus && (n.dataset.focus || n.dataset.mapPin)===previous.focus && !n.matches(":disabled"));
        if (previous?.focus && !target && attempts++ < 10) {
          requestAnimationFrame(refocus);
          return;
        }
        const nextFocus = target || close.current || search.current;
        if (nextFocus===search.current && matchMedia("(pointer:coarse)").matches) return;
        nextFocus?.focus({preventScroll:true});
      });
    });
  }
  function open(next: View, keepFocus=false) {
    stack.current.push(snapshot());
    const origin = document.activeElement?.getBoundingClientRect();
    setExpanded(next.panel==="story" && window.matchMedia("(max-width:740px)").matches);
    setView(next);
    requestAnimationFrame(()=>{
      if (panel.current) panel.current.scrollTop=0;
      if (!keepFocus) close.current?.focus({preventScroll:true});
      if (!keepFocus && panel.current && origin && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
        const rect = panel.current.getBoundingClientRect();
        const center = (origin.left+origin.width/2-rect.left)+"px "+(origin.top+origin.height/2-rect.top)+"px";
        const radius = 2*Math.hypot(innerWidth,innerHeight);
        panel.current.animate([
          {clipPath:"circle(1px at "+center+")",opacity:.3},
          {clipPath:"circle("+radius+"px at "+center+")",opacity:1}
        ], {duration:480,easing:"cubic-bezier(.2,.8,.25,1)"});
      }
    });
  }
  function back() {
    const previous = stack.current.at(-1)?.view;
    if (isStory && place && previous?.panel!=="place") {
      setView({panel:"place",location:place.slug});
    } else if (!isStory && (!previous?.panel || previous.panel==="story" && !place)) {
      setView({panel:"places"});
    } else return restore();
    setExpanded(false);
    if (panel.current) panel.current.scrollTop=0;
    close.current?.focus({preventScroll:true});
  }
  function applyFilters(value: typeof clear) {
    setDialog(null);
    setExpanded(false);
    setFilter(value); setPersonId(value.author);
    stack.current=[];
    setView({panel:""});
    setFitRevision(revision=>revision+1);
  }
  function directory(next: Panel) {
    if (view.panel===next) return restore(true);
    if (view.panel) {
      const first=stack.current[0];
      stack.current=first?[first]:[];
      setExpanded(false); setView({panel:next});
      if (panel.current) panel.current.scrollTop=0;
    } else open({panel:next});
  }
  function select(slugs: string[]) {
    open(slugs.length===1 ? {panel:"place",location:slugs[0]} : {panel:"cluster",cluster:slugs});
  }
  function move(by:number) {
    if (!details || total<2 || !place) return;
    const next = (index+by+total)%total;
    if (isStory) setView({...view,story:place.entries[next].id});
    else setView({...view,location:places[next].slug});
    if (panel.current) panel.current.scrollTop=0;
  }
  function reset() {
    setFilter(clear); setPersonId(""); setExpanded(false); setDialog(null); setFitRevision(0);
    setView({panel:""}); stack.current=[];
    controls.current?.overview();
    if (!matchMedia("(pointer:coarse)").matches) search.current?.focus({preventScroll:true});
  }
  function updateSearch(q:string) {
    setFilter({...filter,q});
    if (!view.panel) open({panel:"places"},true);
    else if (view.panel!=="places") directory("places");
    if (panel.current) panel.current.scrollTop=0;
  }
  useEffect(()=>{
    function keys(e:KeyboardEvent) {
      if (dialog || e.defaultPrevented || e.metaKey || e.altKey || e.ctrlKey || !root.current?.contains(e.target as Node)) return;
      if (e.key==="Escape") {
        if (expanded) return;
        if (view.panel) restore();
        else if (full) setFull(false);
        e.preventDefault();
      }
      if ((e.target as HTMLElement).matches("input,select,textarea,[contenteditable=true]") || !details) return;
      if (e.key==="ArrowRight" || e.key==="ArrowLeft") {
        e.preventDefault(); move((e.key==="ArrowRight")!==rtl?1:-1);
      }
    }
    document.addEventListener("keydown",keys);
    return ()=>document.removeEventListener("keydown",keys);
  });

  const types = [
    {key:"article",title:copy.textsLabel,count:summary.articleCount},
    {key:"documentary",title:copy.documentariesLabel,count:summary.documentaryCount},
    {key:"gallery",title:copy.galleriesLabel,count:summary.galleryCount},
  ] as const;
  const tools = [
    {key:"filters",icon:"filter",title:copy.filtersLabel},
    {key:"authors",icon:"user",title:copy.authorsLabel},
    {key:"places",icon:"list",title:ui.places}
  ] as const;
  function linkStory(story:Entry,group:Group) {
    return <button className={styles.row} key={story.id} data-focus={"story-"+story.id}
      onClick={()=>open({panel:"story",location:group.slug,story:story.id})}>
      {story.imageUrl && <span className={styles.thumb}>
        <EditorialPhoto loading="lazy" src={story.imageUrl} alt=""/>
        <Icon name={story.type} size={16}/>
      </span>}
      <span><small>{story.sectionLabel} · {story.date}</small>{story.title}
        {story.author && <small>{story.author}</small>}
      </span>
      <Icon name={rtl?"prev":"next"} size={16}/>
    </button>;
  }
  return <section ref={root} className={styles.map} aria-label={copy.mapStageLabel}
    data-full={full || undefined} data-open={view.panel || undefined} data-expanded={expanded || undefined}>
    <div className={styles.heading}>
      <h1 data-map-ui="">{heading.join(" ")} <span>{last}<em>.</em></span></h1>
      <div data-map-ui="" className={styles.tools}>
        <label className={styles.search}>
          <Icon name="search"/>
          <input type="search" data-focus="search" ref={search} value={filter.q} aria-label={ui.search} placeholder={ui.search}
            onChange={e=>updateSearch(e.target.value)} onClick={()=>{if(filter.q && !view.panel) open({panel:"places"},true);}}
            onKeyDown={e=>{if (e.key==="ArrowDown" || e.key==="Enter") {
              e.preventDefault();
              if (!view.panel) open({panel:"places"});
              else panel.current?.querySelector<HTMLElement>("[data-place]")?.focus();
            }}}/>
        </label>
        <div className={styles.buttons}>
          {tools.map(t=><button key={t.key} data-focus={t.key} aria-label={t.title}
            aria-expanded={t.key==="places" ? view.panel==="places" : dialog===t.key}
            aria-haspopup={t.key==="places"?undefined:"dialog"} data-filtered={t.key==="filters" && filtered}
            onClick={()=>t.key==="places" ? directory("places") : setDialog(t.key)}><Icon name={t.icon} size={17}/><span>{t.title}</span></button>)}
        </div>
      </div>
    </div>

    {dialog==="authors" && <StoryMapAuthorDialog lang={lang} authors={authors}
      initialId={personId || author?.id || ""} figureFor={figureFor} onClose={()=>setDialog(null)}
      onChoose={(person,figure)=>{
        setPersonId(person.id);
        setChoices(previous=>({...previous,[person.id]:figure}));
        try {localStorage.setItem(preferenceKey+person.id,figure);} catch { /* In-memory choice remains active. */ }
      }}
      onApply={person=>applyFilters({...clear,author:person.id})}/>}
    {dialog==="filters" && <StoryMapFilterDialog lang={lang} authors={authors} data={data}
      initial={filter} onApply={value=>applyFilters({...filter,...value})} onClose={()=>setDialog(null)} onClear={reset}/>}
    <button className={styles.full} data-map-ui="" aria-label={full?ui.exit:ui.full} title={full?ui.exit:ui.full}
      aria-pressed={full} onClick={()=>setFull(!full)}><Icon name={full?"close":"expand"}/></button>
    <nav className={styles.controls} data-map-ui="" aria-label={copy.mapStageLabel}>
      <button aria-label={ui.world} title={ui.world} onClick={()=>controls.current?.overview(true)}><Icon name="globe"/></button>
      <button aria-label={copy.resetViewLabel} title={copy.resetViewLabel} onClick={()=>controls.current?.overview()}><Icon name="reset"/></button>
      <button aria-label={copy.zoomInLabel} title={copy.zoomInLabel} onClick={()=>controls.current?.zoom(1)}><Icon name="plus"/></button>
      <button aria-label={copy.zoomOutLabel} title={copy.zoomOutLabel} onClick={()=>controls.current?.zoom(-1)}><Icon name="minus"/></button>
    </nav>

    {view.panel ? <aside className={styles.panel} data-map-ui="" ref={panel}
      aria-label={label} role={expanded?"dialog":undefined} aria-modal={expanded || undefined}>
      <div className={styles.bar}>
        <div className={styles.toolbar}>
          {details ? <button className={styles.back} aria-label={ui.back} onClick={back}>
            <Icon name={rtl?"next":"prev"} size={17}/>{isStory ? ui.placeStories : ui.allPlaces}
          </button> : <h2>{label} <sup>{places.length}</sup></h2>}
          <button className={styles.expand} aria-label={expanded?ui.shrink:ui.expand} onClick={()=>setExpanded(!expanded)}><Icon name={expanded?"down":"up"}/></button>
          <button ref={close} aria-label={copy.closeLabel} onClick={()=>restore(true)}><Icon name="close"/></button>
        </div>
        {details && <div className={styles.location}>
          <div aria-live="polite">
            <h2>{label}</h2>
            <small>{isStory ? ui.preview : getStoryMapCountLabel(place?.totalCount || 0,lang)}</small>
          </div>
          {total>1 && <>
            <button aria-label={ui.previous} onClick={()=>move(-1)}><Icon name={rtl?"next":"prev"}/></button>
            <span className={styles.ordinal}>{index+1}/{total}</span>
            <button aria-label={ui.next} onClick={()=>move(1)}><Icon name={rtl?"prev":"next"}/></button>
          </>}
        </div>}
      </div>
      <div className={styles.content}>
        {!details && <>
          <div className={styles.counts} aria-live="polite">
            {types.map(t=><button key={t.key} onClick={()=>setFilter({...filter,type:filter.type===t.key?"":t.key})}
              aria-pressed={filter.type===t.key}><Icon name={t.key} size={15}/>{t.title} <b>{t.count}</b></button>)}
          </div>
          {filtered && <button className={styles.clear} onClick={reset}>{ui.clear} <Icon name="close" size={14}/></button>}
          {(!groups.length || (view.panel==="cluster" && !places.length)) && <p role="status">{ui.empty}</p>}
        </>}
        {details && !place && <><p role="status">{ui.empty}</p><button className={styles.clear} onClick={reset}>{ui.clear}</button></>}
        {(view.panel==="places" || view.panel==="cluster") && <>
          <div className={styles.sort}>{(["count","alpha"] as const).map(s=>
            <button key={s} aria-pressed={sort===s} onClick={()=>setSort(s)}>{ui[s]}</button>)}</div>
          {places.map(g=><button key={g.slug} className={styles.row} data-place={g.slug} data-focus={"place-"+g.slug}
            onClick={()=>select([g.slug])}>
            <span>{g.name}<small>{[g.country,g.region].filter(Boolean).join(" / ")}</small></span>
            <b>{g.totalCount}</b> <Icon name="go" size={16}/>
          </button>)}
          {filter.q && view.panel==="places" && stories.map(s=>linkStory(s,groups.find(g=>g.entries.some(e=>e.id===s.id))!))}
        </>}
        {place && !current && <>
          {place.entries.map(s=>linkStory(s,place))}
          <a className={styles.action} href={place.archiveHref}>{ui.archive} <Icon name="go"/></a>
        </>}
        {current && <>
          <Preview key={current.id} entry={current} lang={lang}/>
          {(current.locationSlugs?.length || 0)>1 && <><small>{ui.related}</small>
          <div className={styles.sort}>
            {data.groups.filter(g=>g.locationSlugs.some(slug=>current.locationSlugs?.includes(slug))).map(g=>
              <button key={g.slug} aria-pressed={place?.slug===g.slug} data-focus={"related-"+g.slug}
                onClick={()=>{
                  if (!groups.some(p=>p.slug===g.slug)) setFilter({...filter,q:""});
                  select([g.slug]);
                }}>{g.name}</button>)}
          </div></>}
        </>}
      </div>
    </aside> : featured && featuredPlace ?
      <button data-map-ui="" className={styles.feature} data-focus="featured"
        onClick={()=>open({panel:"story",story:featured.id,location:featuredPlace.slug})}>
        {featured.imageUrl && <EditorialPhoto alt="" src={featured.imageUrl}/>}
        <span><small>{featuredPlace.name}</small><strong>{featured.title}</strong></span><Icon name={rtl?"prev":"next"}/>
      </button> :
      <button className={styles.feature} data-map-ui="" onClick={reset}>{filtered?ui.empty+" · "+ui.clear:copy.emptyTitle}</button>}
    <StoryMapLeafletMap fitRevision={fitRevision} groups={groups} active={active?.slug || ""} selected={place?.slug || ""}
      cluster={view.cluster || empty} copy={copy} controls={controls} onSelect={select} figure={figureFor(author)} rtl={rtl}/>
    <div className={styles.credits} data-map-ui="" dir="ltr">
      © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>
      {process.env.NEXT_PUBLIC_CARTO_BASEMAP_KEY?.trim() && <> · © <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a></>}
    </div>
  </section>;
}
