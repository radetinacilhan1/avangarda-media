"use strict";

// Used by both the Content Manager and the API. Decimals stay exact until a
// ratio is converted to CSS geometry. Unit, sign and locale are independent.
const modes = ["auto", "grid", "compare", "sum", "ring", "share", "number"];
const languages = ["sr", "en", "tr", "fr", "de", "es", "el", "ar"];
const MAX_DIGITS = 12;
const SCALE = 10n ** BigInt(MAX_DIGITS);
const clean = v => typeof v === "string" ? v.trim() : "";
const abs = n => n < 0n ? -n : n;
const base = (lang) => lang === "sr" ? "sr-Latn-RS" : lang;
const decimalMark = (lang) => ["ar", "en"].includes(lang) ? "." : ",";
const valueKey = (lang) => lang === "sr" ? "value" : "value_" + lang;
const labelKey = (lang, key) => lang === "sr" ? key : key + "_" + lang;
function parseDecimal(raw, lang) {
  const text = String(raw ?? "").trim()
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 1776))
    .replace(/\u2212/g, "-").replace(/٫/g, ".").replace(/٬/g, ",");
  const decimal = decimalMark(lang);
  const group = decimal === "." ? "," : ".";
  const [integer, fraction, extra] = text.replace(/^[-+]/, "").split(decimal);
  if (text.length > 60 || extra !== undefined || (fraction !== undefined && !/^\d{1,12}$/.test(fraction))) return null;
  const groups = integer.replace(/[\u00a0\u202f ]/g, group).split(group);
  if (!/^\d{1,24}$/.test(groups[0]) || (groups.length > 1 && (groups[0].length > 3 || groups.some((digits, i) => i > 0 && !/^\d{3}$/.test(digits))))) return null;
  const digits = groups.join("");
  if (digits.length > 24) return null;
  const value = BigInt(digits + (fraction || "").padEnd(MAX_DIGITS, "0")) * (text.startsWith("-") ? -1n : 1n);
  return { value, digits: fraction?.length ?? 0, plus: text.startsWith("+") };
}
function format(n, precision, lang, sign = false) {
  const digits = abs(n).toString().padStart(MAX_DIGITS + 1, "0");
  const integer = BigInt(digits.slice(0, -MAX_DIGITS));
  const grouped = new Intl.NumberFormat(base(lang), { numberingSystem: "latn", useGrouping: true }).format(integer);
  const fraction = digits.slice(-MAX_DIGITS).slice(0, precision);
  return (n < 0n ? "−" : sign && n > 0n ? "+" : "") + grouped + (precision ? decimalMark(lang) + fraction : "");
}
const ratio = (part, total) => total ? Number(part) / Number(total) * 100 : 0;
function displayFor(config, lang) {
  const type = config?.type ?? "auto";
  if (!modes.includes(type) || !languages.includes(lang)) throw new Error("Nepoznat prikaz ili jezik.");
  if (type === "auto") return null;
  const percent = type === "grid" || type === "ring";
  const comparison = type === "compare";
  const groups = type === "sum" || type === "share";
  const unit = percent ? "%" : clean(config.unit);
  const prefix = type === "number" ? clean(config.prefix) : "";
  const period = clean(config.period);
  if (prefix.length > 24 || unit.length > 80 || period.length > 80) throw new Error("Skratite prefiks, jedinicu ili period.");
  if (comparison && !unit) throw new Error("Upišite zajedničku jedinicu poređenja.");
  const rows = groups ? config.groups : comparison ? config.comparison : [{ value: config.main }];
  if (!Array.isArray(rows) || (comparison && rows.length !== 2) || (groups && (rows.length < 2 || rows.length > 30))) {
    throw new Error("Za poređenje su potrebna dva reda, za grupe od 2 do 30 redova.");
  }
  const labels = new Set();
  const entries = rows.map(row => {
    const name = clean(row?.name);
    if (groups || comparison) {
      if (!name || name.length > 100 || labels.has(name.toLowerCase())) throw new Error("Svaka stavka mora imati različit naziv do 100 znakova.");
      labels.add(name.toLowerCase());
      if (clean(row.unit) && clean(row.unit) !== unit) throw new Error("Stavke moraju imati istu jedinicu.");
    }
    const parsed = parseDecimal(row?.value, lang);
    if (!parsed) throw new Error("Proverite broj. Decimalni znak za izabrani jezik je „" + decimalMark(lang) + "“. Bez jedinice i do 12 decimala.");
    if (groups && parsed.value < 0n) throw new Error("Vrednosti grupa ne mogu biti negativne.");
    if (percent && (parsed.value < 0n || parsed.value > 100n * SCALE)) throw new Error("Upišite procenat od 0 do 100.");
    return { name, ...parsed };
  });
  const autoDigits = Math.max(...entries.map(r => r.digits));
  const digits = config.precision == null || config.precision === "" ? autoDigits : Number(config.precision);
  if (!Number.isSafeInteger(digits) || digits < 0 || digits > MAX_DIGITS || entries.some(r => r.value % (10n ** BigInt(MAX_DIGITS - digits)) !== 0n)) {
    throw new Error("Preciznost bi promenila uneti broj. Povećajte broj decimala ili izaberite automatsku preciznost.");
  }
  const vals = entries.map(r => r.value);
  let main = vals[0];
  let plus = entries[0].plus;
  if (comparison) {
    const choice = config.primary || "difference";
    if (!["first", "second", "difference"].includes(choice)) throw new Error("Označite glavnu vrednost poređenja.");
    if (choice === "second") { main = vals[1]; plus = entries[1].plus; }
    if (choice === "difference") {
      if (unit === "%" || unit === "٪") throw new Error("Razliku procenata izrazite u procentnim poenima ili istaknite jednu od vrednosti.");
      main = vals[1] - vals[0]; plus = true;
    }
  } else if (groups) {
    main = vals.reduce((n, v) => n + v, 0n);
    if (type === "share" && !main) throw new Error("Za prikaz udela zbir mora biti veći od nule.");
    if (config.distinct !== true) throw new Error("Potvrdite da se grupe ne preklapaju.");
  }
  const display = { type, main: format(main, digits, lang, plus), unit, prefix, period };
  if (percent) {
    display.amount = Number(main) / Number(SCALE);
    display.remainder = format(100n * SCALE - main, Math.max(1, digits), lang) + "%";
  } else if (comparison || groups) {
    const low = vals.reduce((a, b) => a < b ? a : b, 0n);
    const high = vals.reduce((a, b) => a > b ? a : b, 0n);
    const scale = high - low;
    // Distribute rounding remainders to make displayed tenths sum to 100%.
    const tenths = main > 0n && type === "share" ? vals.map(v => v * 1000n / main) : [];
    if (tenths.length) {
      const left = Number(1000n - tenths.reduce((n, v) => n + v, 0n));
      const order = vals.map((v, i) => ({ i, rest: v * 1000n % main })).sort((a,b) => a.rest > b.rest ? -1 : a.rest < b.rest ? 1 : 0);
      for (const { i } of order.slice(0, left)) tenths[i] += 1n;
    }
    display.rows = entries.map(({ name, value }, i) => {
      const row = { name, value: format(value, digits, lang) };
      if (comparison) {
        row.start = ratio((value < 0n ? value : 0n) - low, scale);
        row.width = ratio(abs(value), scale);
      }
      if (type === "share") {
        row.width = ratio(value, main);
        row.share = (!tenths[i] && value ? "<" + format(SCALE / 10n, 1, lang) : format(tenths[i] * SCALE / 10n, 1, lang)) + "%";
      }
      return row;
    });
  }
  return display;
}
function displayText(display) {
  return display.prefix + display.main + (display.unit && display.unit !== "%" ? " " : "") + display.unit;
}
function checkValue(display, lang, value) {
  if (!display) return;
  const confirmed = clean(value);
  if (!confirmed) throw new Error("Potvrdite izračunatu vrednost u polju Vrednost za ovaj jezik.");
  if (confirmed === displayText(display)) return;
  const { prefix, unit } = display;
  const matchesUnits = confirmed.startsWith(prefix) && confirmed.endsWith(unit);
  const number = confirmed.slice(prefix.length, confirmed.length - unit.length);
  const parsed = matchesUnits && parseDecimal(number, lang);
  if (!parsed || parsed.value !== parseDecimal(display.main, lang)?.value) {
    throw new Error("Prikaz i potvrđena vrednost se ne slažu. Proverite unos ili prenesite izračunati broj.");
  }
}
function validatePublished(data) {
  const configs = data.numberDisplay;
  if (configs == null) return;
  if (typeof configs !== "object" || Array.isArray(configs)) throw new Error("Neispravan izbor prikaza.");
  for (const [lang, config] of Object.entries(configs)) {
    if (!config || typeof config !== "object" || Array.isArray(config)) throw new Error("Neispravan unos prikaza.");
    const display = displayFor(config, lang);
    if (!display) continue;
    checkValue(display, lang, data[valueKey(lang)]);
    if (!clean(data.source) || !clean(data.title) || !clean(data.description) || !data.date) throw new Error("Popunite naslov, opis, datum i izvor.");
    let url;
    try { url = new URL(data.sourceUrl); } catch { /* handled below */ }
    if (!url || url.protocol !== "https:" || url.username || url.password) throw new Error("Unesite ispravan HTTPS link izvora.");
  }
}
function publicDisplay(record) {
  const output = {};
  for (const lang of languages) {
    try {
      const display = displayFor(record.numberDisplay?.[lang], lang);
      if (display) {
        checkValue(display, lang, record[valueKey(lang)]);
        output[lang] = display;
      }
    } catch { /* A malformed historical entry still retains its verified text. */ }
  }
  return output;
}
module.exports = { modes, languages, decimalMark, labelKey, valueKey, parseDecimal, displayFor, displayText, checkValue, validatePublished, publicDisplay };
