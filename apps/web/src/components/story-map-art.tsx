import type { StoryMapFigure } from "@/lib/story-map-markers";

const paths = {
  next: <><path d="M3 12h18m-7-7 7 7-7 7"/></>,
  prev: <><path d="M21 12H3m7-7-7 7 7 7"/></>,
  go: <><path d="M5 19 19 5M5 5h14v14"/></>,
  down: <><path d="m5 9 7 7 7-7"/></>,
  up: <><path d="m5 15 7-7 7 7"/></>,
  plus: <><path d="M4 12h16M12 4v16"/></>,
  minus: <><path d="M4 12h16"/></>,
  gallery: <><rect x="3" y="5" width="18" height="15" rx="1.5"/><circle cx="9" cy="10" r="1.8"/><path d="m3 17 5-3 3 2 5-5 5 5"/></>,
  article: <><path d="M4 3h16v18H4zM8 8h8M8 12h8M8 16h5"/></>,
  documentary: <><path d="M2 5h14v14H2zm14 5 6-4v12l-6-4"/></>,
  globe: <><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.7" ry="10"/><path d="M2 12h20"/></>,
  reset: <><path d="M4 5v6h6M4 11a8.4 8.4 0 1 1 2 7"/></>,
  search: <><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></>,
  filter: <><path d="M3 7h4m4 0h10M3 17h10m4 0h4"/><circle cx="9" cy="7" r="2.3"/><circle cx="15" cy="17" r="2.3"/></>,
  close: <><path d="m5 5 14 14M19 5 5 19"/></>,
  expand: <><path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/></>,
  user: <><circle cx="12" cy="7.5" r="4.5"/><path d="M3 21a9 7 0 0 1 18 0"/></>,
  check: <><path d="m4 12 5 5 11-11"/></>,
  list: <><path d="M7 5h14M7 12h14M7 19h14M3 5h.7M3 12h.7M3 19h.7"/></>,
  play: <><path fill="currentColor" d="m7 4 13 8-13 8z"/></>,
};

export function Icon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export const figures: StoryMapFigure[] = ["reporter", "photographer", "microphone", "backpack", "none"];

export function Figure({ kind }: {kind: StoryMapFigure}) {
  const index = figures.indexOf(kind);
  if (index < 0 || kind === "none") return null;
  const accent = ["#ffd32f", "#ed8353", "#74d3ce", "#d1b5fb"][index];
  const accessory = [
    <><path d="M15 36 2 28l-2 5 14 9" fill="#f7f7f2"/><path d="M6 24h13v16H6z" fill="ivory"/><path d="M9 29h7m-7 4h5"/><g data-part="write"><path d="M32 34 19 36l-3-4" strokeWidth="5"/><path stroke="#eee" strokeWidth="2.5" d="M32 34 19 36l-3-4"/><path d="m13 27 6 10" stroke="#e95b30" strokeWidth="3"/></g></>,
    <><g data-part="lens"><path strokeWidth="6" d="M32 37 39 29M14 36l4-8"/><rect x="18" y="21" width="24" height="14" rx="3" fill="#20211e"/><circle cx="31" cy="28" r="6" fill="#faf6ee"/><circle cx="31" cy="28" r="3" fill="#1b2526"/><path stroke="white" d="M21 24h3"/></g></>,
    <><g data-part="talk"><path strokeWidth="6" d="m29 30 9 7 4-6"/><path d="M42 33V19" strokeWidth="4"/><rect x="38" y="12" width="8" height="12" rx="4" fill="#f6f4ef"/><path d="M39 16h6m-6 3h6"/></g></>,
    <><rect x="6" y="28" width="12" height="18" rx="3" fill="#dae0d9"/><path d="M6 38h9M19 26l11 17" strokeWidth="3"/><g data-part="talk"><path d="M30 29 38 35l4-10" strokeWidth="6"/><path d="M41 26v-6m-3 4-1-3m7 3 1-4" stroke="#f4ebda" strokeWidth="2.5"/></g></>,
  ][index];
  return <svg  aria-hidden="true" viewBox="-1 0 50 64" fill="#141512" stroke="#10110e" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="24" cy="58.3" rx="17" ry="3" fill="#0005" stroke="none"/>
    <g strokeWidth="6.8">
    <path d="M20 41 17 55"/>
    <path d="M27 42 31 55"/>
    </g>
    <g fill="#f3efe4">
    <path d="M13 54h8l3 4H13Z"/>
    <path d="M27 54h8l4 4H27Z"/>
    </g>
    <g data-torso="">
    <path d="M14 44Q12 24 22 23h5q8 0 7 21Z" fill={accent}/>
    <path d="M22 26 28 42M32 39h-7" strokeWidth="1.2"/>
    <g data-part="head">
    <path d="M11 13Q10 5 22 4q13 0 13 11l2 4-4 .5Q32 26 24 26 10 25 11 13Z" fill="#f6eee2"/>
    <path d="M12 22Q4 5 19 4l11 1-4 7h-7v5l-5-1Z"/>
    <circle cx="29" cy="15" r="1.5" stroke="none"/>
    <path d="M10 11C10-1 33-1 34 10l7 2-30 1Z" fill={accent}/>
    <path d="M21 4v5m-3-3h6" strokeWidth="1.4"/>
    </g>{accessory}</g>
    </svg>;
}
