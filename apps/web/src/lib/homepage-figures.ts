import type { Lang } from "@/lib/i18n";
import type { SignalItem } from "@/lib/signals";
import { isCompactSignalUnit, splitSignalValue } from "@/lib/signal-value";

type NamedValue = { name: string; value: string };
type Breakdown =
  | { type: "compare"; rows: (NamedValue & { start: number; width: number })[] }
  | { type: "sum"; rows: NamedValue[] }
  | { type: "share"; rows: (NamedValue & { width: number; share: string })[] };
type Ring = { type: "ring"; amount: number; remainder: string };
/** Only the validated public projection comes from /api/signals. */
export type NumberDisplay = { main: string; unit: string; prefix: string; period: string } & (
  | { type: "number" }
  | { type: "grid"; amount: number }
  | Ring | Breakdown
);

export type FigureGraphic =
  | Ring | Breakdown
  | { type: "percent"; percent: number }
  | { type: "means"; period: string; mean: string; year: string; current: string; ratio: number }
  | { type: "parts"; facebook: string; twitter: string };

const celsius = /([+−-]?\d+(?:[.,]\d+)?)\s*(?:°C|درجة مئوية)/gu;
const decimal = (value: string) => Number(value.replace(",", ".").replace("−", "-"));
const precision = (value: string) => value.split(/[.,]/)[1]?.length ?? 0;

// No standalone baseline in the CMS. Only reconstruct a reference mean when
// the source note and the description corroborate the annual mean, period,
// year and the signed deviation. Ambiguous figures stay text only.
function temperature(signal: SignalItem, lang: Lang): FigureGraphic | undefined {
  const note = signal.methodNote ?? "";
  const description = signal.description;
  const year = signal.date?.slice(0, 4);
  const delta = Array.from(signal.value.matchAll(celsius));
  const means = Array.from(note.matchAll(celsius));
  const facts = Array.from(description.matchAll(celsius), m => decimal(m[1]));
  const periods = Array.from(note.matchAll(/\b(\d{4})\s*[–—-]\s*(\d{4})\b/g));
  if (delta.length !== 1 || delta[0][0] !== signal.value || !/^[+−-]/.test(signal.value) ||
      means.length !== 1 || periods.length !== 1 || facts.length !== 2 ||
      !year || !note.includes(year) || !description.includes(year) ||
      !description.includes(periods[0][1]) || !description.includes(periods[0][2]) ||
      +periods[0][1] >= +periods[0][2] || +periods[0][2] >= +year) return;
  const current = decimal(means[0][1]);
  const offset = decimal(delta[0][1]);
  const mean = current - offset;
  const digits = precision(means[0][1]);
  if (current <= 0 || mean <= 0 || digits > 6 || digits !== precision(delta[0][1]) ||
      !facts.includes(current) || !facts.includes(offset)) return;
  const format = new Intl.NumberFormat(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return { type: "means", period: periods[0][0], mean: format.format(mean), year,
    current: format.format(current), ratio: mean / current };
}

// A methods note may also contain participant counts. Only chart explicitly
// named components that add up to the displayed total, without guessing shares.
function postBreakdown(total: string, note: string): FigureGraphic | undefined {
  const grouped = /\d{1,3}(?:[.,\s٬]\d{3})+|\d+/gu;
  const integer = (s: string) => Number(s.replace(/[.,\s٬]/gu, ""));
  if (total.match(grouped)?.[0] !== total || !Number.isSafeInteger(integer(total))) return;
  const values = Array.from(note.matchAll(grouped));
  let facebook = "", twitter = "";
  for (const [i, item] of values.entries()) {
    const start = item.index + item[0].length;
    const context = note.slice(start, Math.min(values[i + 1]?.index ?? note.length, start + 45));
    if (/^\s*(?:[\p{L}\p{M}]+\s+){0,3}(?:Facebook|Fejsbuk)/iu.test(context)) {
      if (facebook) return;
      facebook = item[0];
    }
    if (/^\s*(?:tweet|tvit|tuit|تغريد)/iu.test(context)) {
      if (twitter) return;
      twitter = item[0];
    }
  }
  if (facebook && twitter && integer(facebook) + integer(twitter) === integer(total)) {
    return { type: "parts", facebook, twitter };
  }
}

export function figureValue(signal: SignalItem, lang: Lang) {
  const display = signal.numberDisplay;
  if (display?.main) {
    const { main: number, prefix, unit } = display;
    const graphic: FigureGraphic | undefined = display.type === "grid" ? { type: "percent", percent: display.amount }
      : display.type === "number" ? undefined : display;
    return { number, prefix, unit, compact: isCompactSignalUnit(unit), separator: unit === "%" ? "" : " ", graphic };
  }
  const raw = signal.value.trim();
  const percent = raw.match(/^(%?)\s*(\d+(?:[.,٫]\d+)?)(\s*)([%٪]?)$/u);
  if (percent && Boolean(percent[1]) !== Boolean(percent[4])) {
    const amount = decimal(percent[2].replace("٫", "."));
    const number = percent[2].replace(/[.,٫]/u, lang === "ar" || lang === "en" ? "." : ",");
    const graphic: FigureGraphic | undefined = amount <= 100 ? { type: "percent", percent: amount } : undefined;
    return { number, prefix: percent[1], unit: percent[4], compact: true, separator: percent[3], graphic };
  }
  const parts = splitSignalValue(raw.replace(/(\d)(°[CFK])$/u, "$1 $2"));
  const number = parts?.number ?? raw;
  const unit = parts?.unit ?? "";
  const compact = isCompactSignalUnit(unit);
  const graphic = unit === "°C" || unit === "درجة مئوية"
    ? temperature(signal, lang)
    : signal.methodNote && unit && !compact ? postBreakdown(number, signal.methodNote) : undefined;
  return { number, prefix: "", unit, compact, separator: parts?.separator ?? "", graphic };
}
