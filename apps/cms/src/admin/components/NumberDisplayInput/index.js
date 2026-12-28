import React, { forwardRef, useState } from "react";
import styled from "styled-components";
import { useCMEditViewDataManager } from "@strapi/helper-plugin";

const {
  modes, languages, decimalMark, valueKey, labelKey, displayFor, displayText, checkValue,
} = require("../../../number-display");

const names = ["Automatski", "Mreža 10 × 10", "Poređenje", "Zbir po grupama", "Krug", "Udeo u zbiru", "Samo broj"];
const icons = ["◇", "▦", "☰", "∑", "◔", "▰", "#"];
const hints = [
  "Zadržava dosadašnji prikaz potvrđene vrednosti. Ako nema dovoljno podataka za grafikon, čitaoci vide broj.",
  "Jedno polje je jedan procentni poen. Delimično popunjeno polje prikazuje i decimalni deo.",
  "Oba reda koriste istu jedinicu i zajedničku skalu sa nulom. Za razliku se od druge vrednosti oduzima prva.",
  "Zbir se računa iz svih redova. Svaka grupa se računa jednom.",
  "U sredini kruga vidi se preostali procenat.",
  "Dužine segmenata prate izvorne vrednosti. Zbir mora biti veći od nule.",
  "Unesite broj, po potrebi prefiks i jedinicu. Ne popunjavajte redove.",
];

const Panel = styled.section`
  color: ${({ theme }) => theme.colors.neutral800};
  background: ${({ theme }) => theme.colors.neutral0};
  border: 1px solid ${({ theme }) => theme.colors.neutral200};
  padding: 16px; min-width: 0; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere;
  h3, h4 { font-size: 16px; margin-bottom: 8px; font-weight: 700; }
  label { display: grid; gap: 4px; min-width: 0; font-weight: 600; }
  input:not([type=checkbox]), select, button {
    min-height: 40px; border-radius: 3px; padding: 8px;
    border: 1px solid ${({ theme }) => theme.colors.neutral300};
    background: ${({ theme }) => theme.colors.neutral100}; color: inherit;
  }
  input, select { max-width: 100%; width: 100%; min-width: 0; font-size: 15px; }
  input[type=checkbox] { width: auto; margin-inline-end: 8px; }
  button { cursor: pointer; font-size: 14px; }
  button:disabled { opacity: .55; cursor: default; }
  button[aria-pressed=true] { background: #ffd02b; color: #141311; border-color: #ffd02b; }
  :is(input,button,select):focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
  .modes { display: grid; grid-template-columns: repeat(auto-fit,minmax(105px,1fr)); gap: 3px; margin: 12px 0; }
  .modes button { text-align: left; font-size: 13px; }
  .modes span { display: block; font-size: 22px; }
  .fields, .row { display: flex; gap: 10px; flex-wrap: wrap; align-items: flex-end; margin-block: 12px; }
  .fields > label, .row > label { flex: 1 1 128px; }
  .row { border-block-start: 1px solid #8885; padding-top: 10px; gap: 6px; }
  .row button { min-width: 38px; }
  .agree { display: block; margin-top: 12px; }
  .err { margin: 10px 0; color: ${({ theme }) => theme.colors.danger600}; }
  .preview { color: #f8f5ed; background: #0c0c0c; padding: 20px; display: flex; align-items: center; gap: 20px; flex-wrap: wrap; container-type: inline-size; }
  .preview.phone { max-width: 390px; flex-direction: column; align-items: stretch; }
  .preview > div:first-child { flex: 2 1 190px; }
  .preview.phone > div:first-child { flex: auto; }
  .preview strong { color: #ffd02b; font-size: clamp(24px, 9cqw, 58px); display: block; line-height: 1.15; margin-block: 10px; }
  .preview p { margin: 10px 0; }
  .preview small { color: #d1ccc4; font-size: 12px; }
  .chart { flex: 1 1 132px; min-width: 0; }
  .phone .chart { flex: auto; }
  .grid { display: grid; max-width: 175px; grid-template-columns: repeat(10,1fr); gap: 2px; }
  .grid i { aspect-ratio: 1; }
  .ring { display: grid; place-items: center; aspect-ratio: 1; max-width: 190px; border-radius: 50%; }
  .ring b { aspect-ratio: 1; width: 78%; border-radius: 50%; display: grid; place-items: center; background: #0c0c0c; }
  .chart label { color: #ece9e0; margin: 6px 0; }
  .strip, .bar { display: flex; background: #383835; height: 11px; margin-block: 6px; direction: ltr; }
  .bar i { background: #ffd02b; }
`;

function read(value) {
  if (typeof value !== "string") return value || {};
  try { return JSON.parse(value) || {}; } catch { return {}; }
}
function PreviewChart({ data }) {
  if (data.type === "grid") return <div className="chart grid" aria-hidden="true">
    {Array.from({ length: 100 }, (_, index) => <i key={index} style={{ background: "linear-gradient(to right,#ffd02b " + Math.min(100, Math.max(0, (data.amount - index) * 100)) + "%,#383835 0)" }} />)}
  </div>;
  if (data.type === "ring") return <div className="chart ring" style={{ background: "conic-gradient(#ffd02b " + data.amount + "%,#383835 0)" }}><b>{data.remainder}</b></div>;
  if (!data.rows) return null;
  const color = i => i % 2 ? "#aaa89f" : "#ffd02b";
  return <div className="chart">
    {data.type === "share" && <div className="strip">{data.rows.map((row, i) => <i key={i} style={{ background: color(i), width: row.width + "%" }} />)}</div>}
    {data.rows.map((row, i) => <div key={i}><span>{row.name} · <bdi dir="ltr">{row.value} {data.unit} {row.share}</bdi></span>
      {data.type === "compare" && <div className="bar"><i style={{ marginLeft: row.start + "%", width: row.width + "%" }} /></div>}
    </div>)}
  </div>;
}

const NumberDisplayInput = forwardRef(function NumberDisplayInput({ name, value, attribute, onChange, disabled, error }, ref) {
  const { modifiedData: record } = useCMEditViewDataManager();
  const [lang, setLang] = useState("sr");
  const [phone, setPhone] = useState(false);
  const configs = read(value);
  const config = configs[lang] || {};
  const type = config.type || "auto";
  const rowKey = type === "compare" ? "comparison" : "groups";
  const grouped = ["sum", "share"].includes(type);
  const rows = config[rowKey] || [{}, {}];
  const readLabel = key => record[labelKey(lang, key)] || record[key];
  const current = record[valueKey(lang)] || "";
  const put = patch => onChange({ target: { name, type: attribute.type, value: JSON.stringify({ ...configs, [lang]: { ...config, ...patch } }) } });
  const updateRow = (index, patch) => put({ [rowKey]: rows.map((row, i) => i === index ? { ...row, ...patch } : row) });
  const move = (index, step) => {
    const next = [...rows];
    next.splice(index + step, 0, next.splice(index, 1)[0]);
    put({ [rowKey]: next });
  };
  function field(key, label, length = 80) {
    return <label>{label}<input disabled={disabled} maxLength={length} value={config[key] ?? ""} dir="auto" onChange={e => put({ [key]: e.target.value })} /></label>;
  }
  function selectType(choice) {
    const main = config.main ?? (current.trim().match(/^[%٪]?\s*([+−-]?[\d٠-٩۰-۹.,٬٫\s]+)/u)?.[1] || "").trim();
    put({ type: choice, main });
  }
  let data, warning;
  try {
    data = displayFor(config, lang);
    checkValue(data, lang, current);
  } catch (err) { warning = err.message; }
  const description = readLabel("description");
  const source = readLabel("source");
  const hint = !source || !record?.sourceUrl || !description ? "Pre objave unesite objašnjenje, izvor i HTTPS link u odgovarajuća polja." : "";
  return <Panel>
    <h3>Prikaz podatka</h3>
    <label>Jezik podatka<select ref={ref} value={lang} onChange={e => setLang(e.target.value)}>
      {languages.map(code => <option key={code} value={code}>{code.toUpperCase()} · {names[modes.indexOf(configs[code]?.type || "auto")]}</option>)}
    </select></label>
    <div className="modes">{modes.map((mode, i) => <button key={mode} type="button" disabled={disabled} aria-pressed={mode === type} onClick={() => selectType(mode)}>
      <span aria-hidden="true">{icons[i]}</span>{names[i]}</button>)}</div>
    <p>{hints[modes.indexOf(type)]}</p>
    {type !== "auto" && <>
      <p>Decimalni znak za {lang.toUpperCase()} je „{decimalMark(lang)}“. Unesite brojeve bez jedinice. Proverite rezultat u pregledu.</p>
      <div className="fields">
        {type === "number" && field("prefix", "Prefiks", 24)}
        {!(grouped || type === "compare") && field("main", type === "number" ? "Broj" : "Procenat", 60)}
        {!["grid", "ring"].includes(type) && field("unit", "Zajednička jedinica")}
        <label>Decimale<select disabled={disabled} value={config.precision ?? ""} onChange={e => put({ precision: e.target.value })}>
          <option value="">Prema unosu</option>{Array.from({ length: 13 }, (_, i) => <option key={i}>{i}</option>)}
        </select></label>
        {field("period", "Period (inače godina datuma)")}
      </div>
      {type === "compare" && <label>Istaknuta vrednost<select disabled={disabled} value={config.primary || "difference"} onChange={e => put({ primary: e.target.value })}>
        <option value="difference">Razlika</option><option value="first">Prva vrednost</option><option value="second">Druga vrednost</option>
      </select></label>}
      {(grouped || type === "compare") && rows.map((row, i) => <div className="row" key={i}>
        {["name", "value"].map(k => <label key={k}>{k === "name" ? "Naziv" : "Broj"} {i + 1}<input disabled={disabled} value={row[k] || ""} maxLength={k === "name" ? 100 : 60} dir="auto" onChange={e => updateRow(i, { [k]: e.target.value })} /></label>)}
        <button type="button" disabled={disabled || i === 0} aria-label={"Pomeri naviše " + (i + 1)} onClick={() => move(i, -1)}>↑</button>
        <button type="button" disabled={disabled || i + 1 === rows.length} aria-label={"Pomeri naniže " + (i + 1)} onClick={() => move(i, 1)}>↓</button>
        {grouped && <button type="button" disabled={disabled || rows.length < 3} aria-label={"Ukloni red " + (i + 1)} onClick={() => put({ groups: rows.filter((r, j) => i !== j) })}>×</button>}
      </div>)}
      {grouped && <>
        <button type="button" disabled={disabled || rows.length >= 30} onClick={() => put({ groups: [...rows, {}], distinct: false })}>+ Dodaj grupu</button>
        <label className="agree"><input type="checkbox" disabled={disabled} checked={config.distinct === true} onChange={e => put({ distinct: e.target.checked })} />Grupe se ne preklapaju</label>
      </>}
    </>}
    <div className="fields"><h4>Pregled</h4>
      <button type="button" aria-pressed={!phone} onClick={() => setPhone(false)}>Računar</button>
      <button type="button" aria-pressed={phone} onClick={() => setPhone(true)}>Telefon</button>
    </div>
    <div className={"preview" + (phone ? " phone" : "")} dir={lang === "ar" ? "rtl" : "ltr"}>
      <div><small>{readLabel("title")}</small><br /><small>{[readLabel("region"), data?.period || record.date?.slice?.(0,4)].filter(Boolean).join(" / ")}</small>
        <strong><bdi dir="ltr">{data ? displayText(data) : type === "auto" ? readLabel("value") : "—"}</bdi></strong>
        <p>{description}</p><small>{source}</small>
      </div>
      {data && <PreviewChart data={data} />}
    </div>
    {warning && data && <div className="fields">
      <span>Trenutno u polju Vrednost · {current || "—"}</span>
      <button type="button" disabled={disabled} onClick={() => onChange({ target: { name: valueKey(lang), type: "string", value: displayText(data) } })}>Prenesi {displayText(data)} u Vrednost ({lang.toUpperCase()})</button>
    </div>}
    <div role="status" className="err">{warning || hint || (error && "Proverite unos i pokušajte ponovo.")}</div>
  </Panel>;
});

export default NumberDisplayInput;
