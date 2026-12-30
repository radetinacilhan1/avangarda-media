// Keep in sync with the separately built Strapi admin in src/admin/portfolio-tools.js.
function portfolioKey(input: unknown) {
  const s = String(input ?? "").trim().toLowerCase()
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0)-1632))
    .replace(/[۰-۹]/g, d => String(d.charCodeAt(0)-1776));
  const years = Array.from(s.matchAll(/(?:^|[^\d])((?:19|20)\d{2})(?!\d)/g), m => +m[1]);
  if (!years.length) return null;
  const ongoing = /[-–—]\s*$|trenutno|danas|u toku|u tijeku|present|ongoing|current|devam|günümüz|aujourd|en cours|heute|laufend|actualidad|presente|σήμερα|الآن|حاليا/.test(s);
  const start = years[0];
  const last = years[years.length-1];
  const months = Array.from(s.matchAll(/(?:^|\D)(0?[1-9]|1[0-2])[./-](?:19|20)\d{2}(?!\d)/g), m => +m[1]);
  const words = ['januar','februar','mart','april','maj','jun','jul','avgust','septembar','oktobar','novembar','decembar'];
  const named = [...s.matchAll(/[a-zčćžšđ]+/g)].map(m=>words.indexOf(m[0])+1).filter(Boolean);
  const iso = Array.from(s.matchAll(/(?:19|20)\d{2}-(0[1-9]|1[0-2])(?=\D|$)/g),m=>+m[1]);
  const mon = iso.length ? iso : months.length ? months : named;
  const begin = start*100+(mon[0] || 0);
  const end = ongoing ? 999999 : last*100+(mon[mon.length-1] || 0);
  return {begin, end};
}
export function chronological<T>(items: readonly T[], getValue: (entry: T) => unknown, newest=true): T[] {
  return items.map((value,i) => ({value,i,key:portfolioKey(getValue(value))})).sort((a,b) => {
    if (!a.key || !b.key) return Number(!a.key)-Number(!b.key) || a.i-b.i;
    const cmp = newest ? b.key.end-a.key.end || b.key.begin-a.key.begin
                       : a.key.begin-b.key.begin || a.key.end-b.key.end;
    return cmp || a.i-b.i;
  }).map(item=>item.value);
}

export function portfolioPeriod(row: Record<string, unknown>): string {
  for (const key of ["period","period_en","period_tr","period_fr","period_de","period_es","period_el","period_ar"]) {
    const value = row[key];
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}
