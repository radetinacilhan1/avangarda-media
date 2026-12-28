import type { Lang } from "@/lib/i18n";
import { normalizeSerbianLatin } from "@/lib/serbian-latin";
import styles from "./editorial-details.module.css";

import { aiDisclosure } from "@/lib/ai-disclosure";

export function AiDisclosure({ value, lang }: { value?: unknown; lang: Lang }) {
  const data = aiDisclosure(value, lang);
  if (!data) return null;
  return <details className={styles.disclosure}>
    <summary>{data.title}</summary>
    <div>{data.purposes}</div>
    {data.note && <div dir="auto" lang={data.noteLang}>{data.note}</div>}
  </details>;
}

type Segment = { start: number; end: number; kind: "line" | "yellow" | "both" };
type Emphasis = Partial<Record<Lang, { text?: string; ranges?: Segment[] }>>;
export function MarkedText({ text, lang, marks }: { text: string; lang: Lang; marks?: unknown }) {
  const group = (marks as Emphasis | undefined)?.[lang];
  const source = group?.text;
  if (!source || typeof source !== "string" || !Array.isArray(group?.ranges)) return <>{text}</>;
  const formatted = (s: string) => lang==="sr" ? normalizeSerbianLatin(s) : s;
  if (formatted(source).trim() !== text.trim()) return <>{text}</>;
  let last = 0;
  const nodes = [];
  for (const {start,end,kind} of group.ranges) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start<last || end<=start ||
      end>source.length || !["line","yellow","both"].includes(kind)) continue;
    nodes.push(formatted(source.slice(last,start)),
      <span key={start} className={styles[kind]}>{formatted(source.slice(start,end))}</span>);
    last=end;
  }
  return <>{nodes}{formatted(source.slice(last))}</>;
}
