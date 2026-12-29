"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MutableRefObject } from "react";
import type { Map as LeafletMap, Point } from "leaflet";
import type { StoryMapLocationGroup as Group, getStoryMapCopy } from "@/lib/story-map";
import { getStoryMapEffect, summarizeMapStories, type StoryMapFigure } from "@/lib/story-map-markers";
import { box, fits, focusArea, intersects, type Space, type Box } from "@/lib/story-map-layout";
import { Figure, Icon } from "./story-map-art";
import styles from "./story-map-explorer.module.css";

export type Camera = {lat: number; lng: number; zoom: number};
export type MapControl = {
  capture: () => Camera;
  restore: (value: Camera) => void;
  zoom: (by: number) => void;
  results: () => void;
  overview: (world?: boolean) => void;
};
type Props = {
  fitRevision: number;
  groups: Group[];
  active: string;
  selected: string;
  cluster: string[];
  copy: ReturnType<typeof getStoryMapCopy>;
  controls: MutableRefObject<MapControl | null>;
  onSelect: (slugs: string[]) => void;
  figure: StoryMapFigure;
  rtl: boolean;
};

const STORY_MAP_TILE_BASE_URL = "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const STORY_MAP_TILE_KEY = process.env.NEXT_PUBLIC_CARTO_BASEMAP_KEY?.trim() || "";
const STORY_MAP_TILE_URL = STORY_MAP_TILE_KEY
  ? `${STORY_MAP_TILE_BASE_URL}?key=${encodeURIComponent(STORY_MAP_TILE_KEY)}`
  : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

function average(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / Math.max(values.length, 1);
}

function buildRenderMarkers(
  leaflet: typeof import("leaflet"),
  map: LeafletMap,
  groups: Group[], selected: string
) {
  const zoom = map.getZoom();
  const radius = 56;

  // Greedy spatial clustering must use canonical identities, never translated label order.
  const working = groups.slice()
    .sort((left, right) => left.latitude - right.latitude || left.longitude - right.longitude || left.slug.localeCompare(right.slug, "en"))
    .map((group) => ({
    group,
    point: map.project([group.latitude, group.longitude], zoom),
  }));

  const clusters: Array<{
    points: Point[];
    members: Group[];
    center: Point;
  }> = [];

  for (const item of working) {
    const target = item.group.slug !== selected && clusters.find((cluster) => cluster.members[0].slug !== selected && cluster.center.distanceTo(item.point) <= radius);

    if (!target) {
      clusters.push({
        points: [item.point],
        members: [item.group],
        center: leaflet.point(item.point.x, item.point.y),
      });
      continue;
    }

    target.points.push(item.point);
    target.members.push(item.group);
    target.center = leaflet.point(
      average(target.points.map((point) => point.x)),
      average(target.points.map((point) => point.y))
    );
  }

  return clusters.map((cluster, index) => {
    const memberSlugs = cluster.members.map((member) => member.slug);
    const summary = summarizeMapStories(cluster.members.flatMap((member) => member.entries));
    const latitude = average(cluster.members.map((member) => member.latitude));
    const longitude = average(cluster.members.map((member) => member.longitude));

    return {
      id: cluster.members.length === 1 ? cluster.members[0].slug : `cluster-${index}-${memberSlugs.join("-")}`,
      latitude,
      longitude,
      ...summary,
      primary: cluster.members.slice().sort((a,b) => b.totalCount-a.totalCount)[0],
      tooltip:
        cluster.members.length === 1
          ? cluster.members[0].name
          : cluster.members
              .slice(0, 3)
              .map((member) => member.name)
              .join(" | "),
      memberSlugs,
      isCluster: cluster.members.length > 1,
    };
  });
}


function measure(root: HTMLElement): Space {
  const {left, top, width, height} = root.getBoundingClientRect();
  const elements = Array.from(root.querySelectorAll<HTMLElement>("[data-map-ui]"));
  const widget = document.querySelector<HTMLElement>(".assistant-widget");
  if (widget && !root.hasAttribute("data-full")) elements.push(widget);
  const blocked = elements.map(el => el.getBoundingClientRect()).filter(r => r.width && r.height)
    .map(r => ({left:r.left-left, right:r.right-left, top:r.top-top, bottom:r.bottom-top}))
    .filter(r => r.bottom > 0 && r.top < height && r.right > 0 && r.left < width);
  return {width, height, blocked};
}

type Pins = ReturnType<typeof buildRenderMarkers>;

// The basemap and controls are siblings. Never create a Leaflet tooltip pane
// or a second keyboard target behind an occluded button.
function placePins(root: HTMLElement, layer: HTMLElement, map: LeafletMap, pins: Pins) {
  const space = measure(root);
  const occupied: Box[] = [];
  const nodes = Array.from(layer.querySelectorAll<HTMLButtonElement>("[data-map-pin]"));
  // Finish all layout reads before writing transforms and visibility.
  const items = nodes.map((node,i) => {
    const pin = pins[i];
    const {x,y} = map.latLngToContainerPoint([pin.latitude,pin.longitude]);
    const label = node.querySelector<HTMLElement>("[data-label]")!;
    const actor = node.querySelector<HTMLElement>("[data-figure]");
    const hit = box(x,y,58,58);
    if (pin.isCluster) { hit.right += 5; hit.top -= 5; }
    const visible = fits(space,hit) && !occupied.some(b => intersects(b,box(x,y,42,42),-6));
    if (visible) occupied.push(hit);
    return {node,x,y,label,actor,visible,w:label.offsetWidth,h:label.offsetHeight};
  });
  const free = (r: Box) => fits(space,r) && !occupied.some(other=>intersects(other,r,0));
  for (const {node,x,y,label,actor,visible,w,h} of items) {
    node.style.transform = "translate3d(" + (x-22) + "px," + (y-22) + "px,0)";
    node.style.visibility = visible ? "visible" : "hidden";
    node.disabled = !visible;
    if (!visible) {
      label.style.visibility = "hidden";
      if (actor) actor.style.visibility = "hidden";
      continue;
    }
    const actorBox = actor && [[0,-66],[-36,-66],[36,-66],[-56,-66],[56,-66],[-59,-8],[59,-8]]
      .map(([dx,dy])=>box(x+dx,y+dy,48,58)).find(free);
    if (actor) {
      actor.style.visibility = actorBox ? "visible" : "hidden";
      if (actorBox) {
        actor.style.left = (actorBox.left-x+22)+"px";
        actor.style.top = (actorBox.top-y+22)+"px";
        occupied.push(actorBox);
      }
    }
    const labelBox = [0,-.36,.36].flatMap(dx=>[1,-1].map(dy=>box(x+dx*w,y+dy*(31+h/2),w,h)))
      .concat([-1,1].map(dx=>box(x+dx*(36+w/2),y,w,h))).find(free);
    label.style.visibility = labelBox ? "visible" : "hidden";
    if (labelBox) {
      label.style.left = (labelBox.left+w/2-x+22)+"px";
      label.style.top = (labelBox.top-y+22)+"px";
      occupied.push(labelBox);
    }
  }
}

export function StoryMapLeafletMap({fitRevision, groups, active, selected, cluster, copy, controls, onSelect, figure, rtl}: Props) {
  const tiles = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const [instance,setInstance] = useState<{map:LeafletMap; leaflet: typeof import("leaflet")}>();
  const [pins,setPins] = useState<Pins>([]);
  const paints = useRef<Pins>([]);
  const redraw = useRef<() => void>();
  const view = useRef({selected, cluster, groups});
  useLayoutEffect(() => { view.current = {selected, cluster, groups}; }, [selected, cluster, groups]);

  useEffect(() => {
    let disposed = false;
    let cleanup: (()=>void) | undefined;
    void import("leaflet").then(leaflet => {
      if (disposed || !tiles.current || !layer.current) return;
      const root = tiles.current.parentElement!;
      const map = leaflet.map(tiles.current, {
        attributionControl:false, zoomControl:false, minZoom:1, maxZoom:15,
        zoomSnap:0.25, worldCopyJump:true, boxZoom:false, zoomAnimation:false,
        fadeAnimation:!matchMedia("(prefers-reduced-motion: reduce)").matches
      });
      leaflet.tileLayer(STORY_MAP_TILE_URL, {
        subdomains:"abcd", maxZoom:20, crossOrigin:true, keepBuffer:2, updateWhenZooming:false,
        referrerPolicy:"strict-origin-when-cross-origin",
      }).addTo(map);
      const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
      const aim = (lat:number, lng:number, z:number, x:number, y:number, smooth=false) => {
        const zoom = Math.max(1,Math.min(15,Math.round(z*4)/4));
        const pt = map.project([lat,lng],zoom).subtract(leaflet.point(x,y).subtract(map.getSize().divideBy(2)));
        const center = map.unproject(pt,zoom);
        if (smooth && !reduced()) map.flyTo(center,zoom,{duration:0.46});
        else map.setView(center,zoom,{animate:false});
      };
      let mode: "start" | "world" | "focus" | "free" = "start";
      const overview = (world=false) => {
        mode = world ? "world" : "start";
        const {width:w,height:h,top:origin} = root.getBoundingClientRect();
        const mobile = w<=740;
        // On phones, center the Balkans in the usable strip between the tools and the card.
        const tools = mobile && root.querySelector<HTMLElement>('[data-focus="search"]')?.closest("[data-map-ui]");
        const card = mobile && root.querySelector('[data-focus="featured"]');
        const top = tools && tools.clientHeight ? tools.getBoundingClientRect().bottom-origin : 0;
        const bottom = card && card.clientHeight ? card.getBoundingClientRect().top-origin : h;
        const scale = Math.min(w/5.4, mobile ? (bottom-top)/4.65 : (h-75)/4.72,156);
        const x = mobile ? (rtl ? .54 : .46) : (rtl ? .4 : .6);
        aim(world?22:44,world?10:19.84,world?Math.log2(w/256):Math.log2(Math.max(25,scale)*360/256),
          w*(world ? .5 : x),mobile ? (top+bottom)/2 : h*.51);
      };
      overview();
      let clusterZoom = map.getZoom();
      function focus(smooth:boolean) {
        const {selected,cluster,groups} = view.current;
        const list = groups.filter(g => selected ? g.slug===selected : cluster.includes(g.slug));
        if (!list.length) return;
        mode="focus";
        const area = focusArea(measure(root));
        const bounds = leaflet.latLngBounds(list.map(g => [g.latitude,g.longitude] as [number,number]));
        const point = bounds.getCenter();
        if (smooth) clusterZoom = map.getZoom()+2;
        const z = selected ? Math.max(8.5,map.getZoom()) :
          Math.min(clusterZoom, map.getBoundsZoom(bounds,false,map.getSize().subtract(leaflet.point(Math.max(50,area.w-90),Math.max(50,area.h-90)))));
        aim(point.lat,point.lng,z,area.x,area.y,smooth);
      }
      controls.current = {
        capture: () => ({lat:map.getCenter().lat,lng:map.getCenter().lng,zoom:map.getZoom()}),
        restore: v => { mode="free"; map.stop().setView([v.lat,v.lng],v.zoom,{animate:false}); },
        zoom: by => { mode="free"; map.stop().setZoom(map.getZoom()+by); },
        results: () => {
          const {groups} = view.current;
          if (!groups.length) return overview();
          mode="free";
          const area = focusArea(measure(root));
          const bounds = leaflet.latLngBounds(groups.map(g=>[g.latitude,g.longitude] as [number,number]));
          const point = bounds.getCenter();
          const padding = map.getSize().subtract(leaflet.point(Math.max(50,area.w-90),Math.max(50,area.h-90)));
          aim(point.lat,point.lng,Math.min(8.5,map.getBoundsZoom(bounds,false,padding)),area.x,area.y);
        },
        overview
      };
      let frame = 0, resize = false;
      function request() {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          if (resize) {
            resize=false;
            map.invalidateSize({pan:true,animate:false});
            if (mode==="focus") focus(false);
            else if (mode!=="free") overview(mode==="world");
          }
          frame=0;
          if (layer.current) placePins(root,layer.current,map,paints.current);
        });
      }
      const userMove = () => { mode="free"; };
      map.on("move zoom resize", request);
      map.on("dragstart boxzoomstart", userMove);
      const canvas = tiles.current;
      canvas.addEventListener("wheel", userMove);
      canvas.addEventListener("keydown", userMove);
      const sync = () => { resize=true; request(); };
      const watcher = new ResizeObserver(sync);
      watcher.observe(root);
      const observe = () => {
        watcher.disconnect();
        watcher.observe(root);
        root.querySelectorAll("[data-map-ui]").forEach(el=>watcher.observe(el));
      };
      const mutations = new MutationObserver(records=>{
        if (records.some(record=>record.target===root)) {
          observe(); request();
        }
      });
      mutations.observe(root,{childList:true,subtree:true});
      observe();
      document.fonts.addEventListener("loadingdone",sync);
      window.visualViewport?.addEventListener("resize",sync);
      window.addEventListener("scroll",request,{passive:true});
      redraw.current = () => { focus(true); request(); };
      setInstance({map,leaflet});
      cleanup=()=>{
        controls.current=null;
        watcher.disconnect(); mutations.disconnect();
        document.fonts.removeEventListener("loadingdone",sync);
        window.visualViewport?.removeEventListener("resize",sync);
        window.removeEventListener("scroll",request);
        canvas.removeEventListener("wheel",userMove);
        canvas.removeEventListener("keydown",userMove);
        map.off("move zoom resize", request);
        cancelAnimationFrame(frame); map.remove();
      };
    });
    return () => { disposed=true; cleanup?.(); };
  }, [controls,rtl]);

  useLayoutEffect(() => {
    if (!instance) return;
    const {map, leaflet} = instance;
    const update = () => setPins(buildRenderMarkers(leaflet,map,groups,selected).sort((a,b)=>
      Number(b.memberSlugs.includes(active))-Number(a.memberSlugs.includes(active)) || b.totalCount-a.totalCount));
    update();
    map.on("zoomend",update);
    return () => { map.off("zoomend",update); };
  }, [instance,groups,selected,active]);
  useLayoutEffect(() => {
    paints.current = pins;
    if (instance && layer.current) placePins(layer.current.parentElement!,layer.current,instance.map,pins);
  }, [instance,pins,figure]);
  useEffect(() => {
    if (instance && fitRevision && !view.current.selected) controls.current?.results();
  }, [controls,instance,fitRevision]);
  useEffect(() => {
    if (instance && (selected || cluster.length)) redraw.current?.();
  }, [instance, selected, cluster]);

  return <>
    <div ref={tiles} dir="ltr" className={styles.tiles} role="region" aria-label={copy.mapStageLabel} />
    <div ref={layer} dir="ltr" className={styles.pins}>
      {pins.map(pin => {
        const highlighted = pin.memberSlugs.includes(active);
        const type = pin.galleryCount ? "gallery" : pin.documentaryCount ? "documentary" : "article";
        const counts = [pin.articleCount && copy.textsLabel+" "+pin.articleCount,
          pin.documentaryCount && copy.documentariesLabel+" "+pin.documentaryCount,
          pin.galleryCount && copy.galleriesLabel+" "+pin.galleryCount].filter(Boolean).join(", ");
        return <button type="button" className={styles.pin} data-map-pin={pin.id} key={pin.id}
          aria-label={pin.tooltip+" · "+counts} data-effect={getStoryMapEffect(pin.authors)}
          aria-pressed={highlighted} onClick={()=>onSelect(pin.memberSlugs)}>
          <span className={styles.disc} data-small={pin.totalCount<5}>
            {pin.totalCount>1 || pin.isCluster ? pin.totalCount : <Icon name={type} size={17}/>}
          </span>
          {pin.isCluster && <span className={styles.plus}>+</span>}
          {highlighted && figure !== "none" && <span data-figure=""><Figure kind={figure}/></span>}
          <span data-label="" dir="auto">{pin.primary.name}</span>
        </button>;
      })}
    </div>
  </>;
}
