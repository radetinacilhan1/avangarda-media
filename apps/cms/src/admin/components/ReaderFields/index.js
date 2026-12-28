import React, { forwardRef, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { useCMEditViewDataManager } from "@strapi/helper-plugin";

const languages = {sr:"Srpski",en:"Engleski",tr:"Turski",fr:"Francuski",de:"Nemački",es:"Španski",el:"Grčki",ar:"Arapski"};
const purposes = {
  editing:"Uređivanje teksta", proofreading:"Lektura", translation:"Prevod", transcription:"Transkripcija",
  summary:"Sažimanje izvora", analysis:"Obrada podataka", alt:"Opis ili alt tekst fotografije",
  photo:"Obrada fotografije", illustration:"Generisanje ilustracije", audioVideo:"Audio ili video", other:"Drugo",
};
const actions = {line:"Podvuci", yellow:"Žuta slova", both:"Oba stila", none:"Ukloni"};
const Panel = styled.section`
  color: ${p=>p.theme.colors.neutral800}; border: 1px solid ${p=>p.theme.colors.neutral200};
  background: ${p=>p.theme.colors.neutral0}; padding: 14px; font-size: 14px; line-height: 1.5;
  border-radius: 5px; min-width:0;
  & > label, legend { display:block; font-weight:600; margin-block:4px; }
  select, textarea, button {
    min-height: 40px; border-radius: 4px; padding: 8px 12px; color: inherit; font: inherit;
    border: 1px solid ${p=>p.theme.colors.neutral300}; background: ${p=>p.theme.colors.neutral100};
  }
  select, textarea { width:100%; max-width:100%; display:block; margin:6px 0 10px; }
  select { max-width:26rem; }
  button { cursor:pointer; } button:disabled {cursor:default; opacity:.5;}
  .choices { display:grid; grid-template-columns: repeat(auto-fit,minmax(min(215px,100%),1fr)); gap:6px; margin-block:12px; }
  .choices label, .buttons { display:flex; gap:8px; align-items:center; }
  .buttons { flex-wrap:wrap; }
  input[type=checkbox] { width:17px; height:17px; flex-shrink:0; }
  .sample { padding:14px; margin-top:10px; white-space:pre-wrap; background:#151515; color:#f4f2ec;
    font: 21px/1.5 Georgia,serif; overflow-wrap:anywhere; }
  .line, .both { text-decoration: underline #ffd12d; text-underline-offset:.16em; }
  .yellow, .both { color:#ffd12d; }
  [role=alert] { color:${p=>p.theme.colors.danger600}; }
`;

function parse(raw) {
  try { return typeof raw === "string" ? JSON.parse(raw) || {} : raw || {}; }
  catch { return {}; }
}
function update({name,attribute,onChange}, value) {
  onChange({target:{name, type:attribute.type, value:typeof value === "string" ? value : JSON.stringify(value)}});
}
function Language({lang,setLang}) {
  return <label>Jezik
    <select value={lang} onChange={e=>setLang(e.target.value)}>{Object.entries(languages).map(([id,name])=>
      <option key={id} value={id}>{name}</option>)}</select></label>;
}

export const InitialField = forwardRef(function InitialField(props,ref){
  const {name,value,disabled}=props;
  return <Panel>
    <label htmlFor={name}>Žuti inicijal</label>
    <select id={name} name={name} ref={ref} disabled={disabled} value={value || "first"} onChange={e=>update(props,e.target.value)}>
      <option value="first">Prvi pasus članka</option>
      <option value="sections">Prvi pasus članka i svakog odeljka</option>
      <option value="off">Bez inicijala</option>
    </select>
    <p>Uvod, naslovi, potpisi i citati se preskaču. Pisma sa spojenim slovima zadržavaju prirodan slog.</p>
  </Panel>;
});

export const AiField = forwardRef(function AiField(props,ref){
  const {name,value,disabled,error}=props;
  const {slug}=useCMEditViewDataManager();
  const [lang,setLang]=useState("sr");
  const {status="unknown",purposes:chosen=[],notes={}}=parse(value);
  if (name.includes(".") && slug && slug !== "api::gallery.gallery") return null;
  const needsOther = chosen.includes("other") && !Object.values(notes).some(note=>note.trim());
  return <Panel>
    <label htmlFor={name}>Kako je korišćen AI{name.includes(".")?" za ovu fotografiju":slug==="api::gallery.gallery"?" za celu galeriju":""}</label>
    <select id={name} name={name} ref={ref} value={status} disabled={disabled}
      onChange={e=>update(props,{status:e.target.value})}>
      <option value="unknown">Nije uneto</option><option value="no">Ne</option><option value="yes">Da</option>
    </select>
    {status==="yes" && <fieldset disabled={disabled}>
      <legend>Namene upotrebe</legend>
      <div className="choices">{Object.entries(purposes).map(([id,label])=><label key={id}>
        <input type="checkbox" checked={chosen.includes(id)} onChange={e=>update(props,{status,notes,
          purposes:e.target.checked?[...chosen,id]:chosen.filter(p=>p!==id)})}/>{label}</label>)}</div>
      <Language lang={lang} setLang={setLang}/>
      <label>Javna napomena o korišćenju i uredničkoj proveri
        <textarea rows={3} maxLength={600} dir={lang==="ar"?"rtl":"ltr"} value={notes[lang]||""}
          onChange={e=>update(props,{status,purposes:chosen,notes:{...notes,[lang]:e.target.value}})} />
      </label>
      {(!chosen.length || needsOther) && <p role="alert">{needsOther?"Opišite drugu namenu u javnoj napomeni.":"Izaberite najmanje jednu namenu."}</p>}
      <p>Izbor „Ne“ ili „Nije uneto“ uklanja prethodne namene i napomene pri snimanju.</p>
    </fieldset>}
    {error && <p role="alert">Proverite podatke o upotrebi AI.</p>}
  </Panel>;
});

// Keep marks that lie outside the edited span. Never search/replace all matching words.
function align(saved,text) {
  const old = saved?.text || "";
  const ranges = saved?.ranges || [];
  if (old===text) return ranges;
  let head=0,tail=0;
  const limit=Math.min(old.length,text.length);
  while(head<limit && old[head]===text[head]) head++;
  while(tail<limit-head && old[old.length-tail-1]===text[text.length-tail-1]) tail++;
  const shift=text.length-old.length;
  return ranges.flatMap(r=> r.end<=head ? [r] : r.start>=old.length-tail ? [{...r,start:r.start+shift,end:r.end+shift}] : []);
}
function applyRange(ranges,start,end,kind) {
  const next=ranges.flatMap(r=>{
    if(r.end<=start||r.start>=end)return [r];
    return [...(r.start<start?[{...r,end:start}]:[]),...(r.end>end?[{...r,start:end}]:[])];
  });
  if(kind!=="none") next.push({start,end,kind});
  return next.sort((a,b)=>a.start-b.start);
}
function Preview({text,ranges}) {
  let offset=0;
  const parts=[];
  for(const {start,end,kind} of ranges) {
    parts.push(text.slice(offset,start),<span key={start} className={kind}>{text.slice(start,end)}</span>);
    offset=end;
  }
  return <div className="sample" dir="auto">{parts}{text.slice(offset)}</div>;
}
export const EmphasisField=forwardRef(function EmphasisField(props,ref) {
  const {name,value,disabled}=props;
  const {modifiedData}=useCMEditViewDataManager();
  const data=parse(value);
  const [lang,setLang]=useState("sr");
  const field=useRef(null);
  const source=code=>modifiedData[code==="sr"?"text":"text_"+code] || "";
  const text=source(lang);
  const ranges=align(data[lang],text);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    if(disabled) return;
    const next={...data};
    let changed=false;
    for(const code of Object.keys(languages)) {
      const current=modifiedData[code==="sr"?"text":"text_"+code];
      if(typeof current!=="string" || !data[code] || current===data[code].text)continue;
      next[code]={text:current,ranges:align(data[code],current)};
      changed=true;
    }
    if(changed) update(props,next);
  },[modifiedData,value,disabled]);
  const mark=kind=>{
    const {selectionStart:start,selectionEnd:end}=field.current;
    if(start===end)return setMessage("Prvo označite deo teksta mišem ili dodirom.");
    const next=applyRange(ranges,start,end,kind);
    update(props,{...data,[lang]:{text,ranges:next}});
    setMessage("");
    field.current.focus();
    field.current.setSelectionRange(start,end);
  };
  return <Panel>
    <h3>Naglasci u uredničkom signalu</h3>
    <Language lang={lang} setLang={code=>{setLang(code);setMessage("")}}/>
    <label htmlFor={name}>Označite reči ili deo rečenice. Tekst menjajte u polju odgovarajućeg jezika iznad.</label>
    <textarea dir="auto" id={name} ref={el=>{field.current=el; if(typeof ref==="function") ref(el); else if(ref) ref.current=el;}}
      value={text} placeholder="Unesite tekst na izabranom jeziku." rows={4} readOnly />
    <div className="buttons">{Object.entries(actions).map(([kind,label])=><button type="button" key={kind}
      disabled={disabled||!text} onMouseDown={e=>e.preventDefault()} onClick={()=>mark(kind)}>{label}</button>)}</div>
    <p role="status">{message}</p>
    {text && <Preview text={text} ranges={ranges}/>}
  </Panel>;
});
