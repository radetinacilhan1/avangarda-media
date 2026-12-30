const { canEdit } = require("./photo-editing");

// Same ordering as the independently built web app in lib/portfolio-order.ts.
function portfolioKey(input) {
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
function chronological(items, getValue, newest=true) {
  return items.map((value,i) => ({value,i,key:portfolioKey(getValue(value))})).sort((a,b) => {
    if (!a.key || !b.key) return Number(!a.key)-Number(!b.key) || a.i-b.i;
    const cmp = newest ? b.key.end-a.key.end || b.key.begin-a.key.begin
                       : a.key.begin-b.key.begin || a.key.end-b.key.end;
    return cmp || a.i-b.i;
  }).map(item=>item.value);
}

const languages = ['sr','en','tr','fr','de','es','el','ar'];
const fieldFor = (base, lang) => lang === "sr" ? base : base+"_"+lang;

// Follow the same component and field grants used by Content Manager and photos.
// Read access covers the source, old destination values and selector labels.
function portfolioAccess(manager, group) {
  const { isCreatingEntry, createActionAllowedFields, updateActionAllowedFields,
    readActionAllowedFields, layout, allLayoutData } = manager;
  const allowed = isCreatingEntry ? createActionAllowedFields : updateActionAllowedFields;
  const root = group === "profile";
  const component = allLayoutData?.components?.[layout?.attributes?.[group]?.component];
  const has = (list, key) => root ? Array.isArray(list) && list.includes(key) : canEdit(list, group, key);
  const readable = key => has(isCreatingEntry ? allowed : readActionAllowedFields, key);
  const editable = (model, key) => model?.metadatas?.[key]?.edit?.editable !== false;
  const writable = key => readable(key) && has(allowed, key) &&
    (root ? editable(layout, key) : editable(layout, group) && editable(component, key));
  return { readable, writable };
}
function planValues(row, base, from, replace, allowed) {
  if (!row || !languages.includes(from) || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(base)) return [];
  const value = row[fieldFor(base, from)];
  if (typeof value !== "string" || !value.trim()) return [];
  return languages.filter(code=>code!==from).map(code=>{
    const name=fieldFor(base,code);
    const old=row[name];
    if (!allowed(name) || old===value || (old!=null && typeof old!=="string")) return null;
    if (!replace && old!=null && old.trim()) return null;
    return {code,name,old,value};
  }).filter(Boolean);
}
function filledRow(row,plan) {
  if (!plan.length) return row;
  return {...row,...Object.fromEntries(plan.map(x=>[x.name,x.value]))};
}

function getPeriod(row, readable = () => true) {
  return languages.map(lang => fieldFor("period", lang)).filter(readable).map(key => row?.[key])
    .find(value => typeof value === "string" && value.trim()) || "";
}

module.exports = { chronological, portfolioKey, planValues, filledRow, languages, fieldFor, getPeriod, portfolioAccess };
