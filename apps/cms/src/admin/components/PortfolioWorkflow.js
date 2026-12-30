import React, { useState } from "react";
import { Button, ModalBody, ModalFooter, ModalHeader, ModalLayout, Typography } from "@strapi/design-system";
import { useCMEditViewDataManager } from "@strapi/helper-plugin";
import styled, { createGlobalStyle } from "styled-components";
import { chronological, fieldFor, getPeriod, languages, planValues, portfolioAccess } from "../portfolio-tools";

const groups = {
  experience: "Radno iskustvo", education: "Obrazovanje", projects: "Projekti",
  publications: "Publikacije", certifications: "Sertifikati", trainings: "Obuke",
  awards: "Nagrade", timelineItems: "Vremenska linija", profile: "Osnovni podaci",
  skills: "Veštine", languages: "Jezici", focusAreas: "Oblasti rada", customSections: "Dodatni odeljci",
};
const fields = {
  period: "Period", title: "Naslov", subtitle: "Podnaslov", organisation: "Organizacija",
  location: "Lokacija", description: "Opis", body: "Tekst", label: "Naziv",
  shortBio: "Kratka biografija", quote: "Citat", role: "Uloga", longBio: "Biografija",
};
const special = {
  profile: ["role", "location", "shortBio", "quote", "longBio"],
  focusAreas: ["title","body"], customSections: ["title","body"], skills: ["label"], languages: ["label"],
  timelineItems: ["title","description","location"],
};
const ordinary = ["period","title","subtitle","organisation","location","description"];
const PortalLayer = createGlobalStyle`
  body > div:has([data-avangarda-portfolio-dialog]) { position: relative; z-index: 1100; }
`;
const langTitles = {sr:"Srpski",en:"Engleski",tr:"Turski",fr:"Francuski",de:"Nemački",es:"Španski",el:"Grčki",ar:"Arapski"};
const Form = styled.div`
  display: grid; gap: 16px; color: ${({ theme }) => theme.colors.neutral800};
  font-size: 14px; line-height: 1.5; overflow-wrap: anywhere;
  > div { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%),1fr)); gap: 12px; }
  label { display: grid; gap: 5px; min-width: 0; }
  select { display: block; width: 100%; min-width: 0; color: inherit; font: inherit;
    padding: 8px; border-radius: 4px; border: 1px solid ${({theme})=>theme.colors.neutral300};
    background: ${({theme})=>theme.colors.neutral0}; }
  p, li { color: inherit; white-space: pre-wrap; }
  li { padding: 6px 0; border-bottom: 1px solid ${({theme})=>theme.colors.neutral200}; }
  ol { padding-inline-start: 1.6em; list-style: decimal; }
  button { justify-self: start; }
`;

function Select({ title, value, options, change }) {
  return <label>{title}<select value={value} onChange={e=>change(e.target.value)}>
    {options.map(([key,label])=><option value={key} key={key}>{label}</option>)}
  </select></label>;
}

function Panel({ manager, sections, close }) {
  const { modifiedData: data, onChange } = manager;
  const [selection,setGroup] = useState(sections[0].group);
  const { group, readable, writable, available } = sections.find(s=>s.group===selection) || sections[0];
  const [chosen,setChosen] = useState(null);
  const [rawField,setField] = useState("period");
  const [language,setFrom] = useState("sr");
  const [replace,setReplace] = useState(false);
  const [phase,setPhase] = useState("edit");
  const [mode,setMode] = useState("desc");
  const root=group==="profile", timeline=group==="timelineItems", sortable=timeline || !special[group];
  const base=available.includes(rawField) ? rawField : available[0];
  const sources=languages.filter(lang=>readable(fieldFor(base,lang)));
  const from=sources.includes(language) ? language : sources[0];
  const rows = root ? [data] : Array.isArray(data[group]) ? data[group] : [];
  const period = item=>timeline ? (readable("year") && item.year) : getPeriod(item,readable);
  const list = rows.map((row,index)=>({row,index}));
  const sorted = sortable ? chronological(list,x=>period(x.row),mode==="desc") : list;
  const index = chosen !== null && rows[chosen] ? chosen : sorted[0]?.index;
  const row = rows[index];
  const source = fieldFor(base,from);
  const value = readable(source) && typeof row?.[source]==="string" ? row[source] : "";
  const changes = value.trim() ? planValues(row,base,from,replace,writable) : [];
  const hasDates = sortable && writable(timeline ? "year" : "period");
  const canSort = hasDates && sorted.some((item,i)=>item.index!==i);
  const title = x => {
    const key = root ? "fullName" : group==="skills" || group==="languages" ? "label" : "title";
    const text = readable(key) && x.row[key];
    return [sortable ? period(x.row)||"Bez datuma" : "", text || "Unos "+(x.index+1)].filter(Boolean).join(" · ");
  };
  const back=()=>{setPhase("edit");setReplace(false)};
  function apply() {
    if (phase==="sort" && canSort) {
      onChange({target:{name:group,type:"json",value:sorted.map(item=>item.row)}});
    } else if (phase==="copy" && changes.length) {
      for (const target of changes) {
        const name = root ? target.name : group+"."+index+"."+target.name;
        onChange({target:{name,value:target.value}});
      }
    } else return;
    close();
  }
  return <ModalLayout onClose={close} labelledBy="portfolio-tools-title">
    <ModalHeader><Typography id="portfolio-tools-title" as="h2" fontWeight="bold">
      {phase==="sort" ? "Proveri redosled" : phase==="copy" ? "Pregled izmena" : "Uredi portfolio"}
    </Typography></ModalHeader>
    <ModalBody><Form data-avangarda-portfolio-dialog>
      {phase==="edit" ? <>
        <div><Select title="Odeljak" value={group} options={sections.map(s=>[s.group,groups[s.group]])} change={g=>{
          setGroup(g);setChosen(null);setField((special[g]||ordinary)[0]);setMode(g==="timelineItems"?"asc":"desc");back();
        }}/>
        {sortable && <Select title="Redosled pregleda" value={mode}
          options={[["desc","Najnovije prvo"],["asc","Najstarije prvo"]]} change={setMode}/>}</div>
        {timeline && <p>Godina je zajednička svim jezicima. Unosi se samo jednom.</p>}
        {!row ? <p>Dodaj prvi unos u formularu, pa otvori ovaj pregled.</p> : <>
          {!root && <Select title="Unos" value={String(index)} options={sorted.map(x=>[String(x.index),title(x)])}
            change={i=>{setChosen(Number(i));back()}}/>}
          {sortable && rows.length>1 && <>
            <p>Spisak iznad je već sortiran. Stavke bez datuma su na kraju. Redosled u obrascu menja se tek kada ga potvrdiš.</p>
            <Button type="button" variant="secondary" disabled={!canSort} onClick={()=>setPhase("sort")}>Poređaj odeljak</Button>
          </>}
          <div><Select title="Polje" value={base} options={available.map(f=>[f,fields[f]])} change={setField}/>
          <Select title="Kopiraj iz jezika" value={from} options={sources.map(l=>[l,langTitles[l]])} change={setFrom}/></div>
          <p dir="auto">{value.trim()?value:"Prvo upiši vrednost u formular ili izaberi drugi jezik."}</p>
          <p>Kopira se samo ovo polje izabranog unosa. Tekst se prenosi doslovno.</p>
        </>}
      </> : phase==="sort" ? <>
        <b>{groups[group]}</b><ol>{sorted.map(x=><li key={x.index}>{title(x)}</li>)}</ol>
      </> : <>
        <b>{groups[group]} / {title({row,index})} / {fields[base]} · {langTitles[from]}</b>
        <p dir="auto">{value}</p>
        <Select title="Šta želiš da promeniš?" value={replace?"replace":"empty"}
          options={[["empty","Popuni samo prazna polja"],["replace","Zameni i postojeće vrednosti"]]}
          change={m=>setReplace(m==="replace")}/>
        {changes.length ? <ul>{changes.map(x=><li key={x.code}><b>{langTitles[x.code]}</b>{"  "}
          <bdi>{x.old?.trim()||"Prazno"}</bdi> → <bdi>{x.value}</bdi></li>)}</ul> :
          <p>Nema dostupnih polja za ovu promenu.</p>}
      </>}
      <p>Izmene se unose u otvoreni formular. Proveri ih, pa sačuvaj profil u Strapi-ju.</p>
    </Form></ModalBody>
    <ModalFooter startActions={<Button type="button" variant="tertiary" onClick={phase==="edit"?close:back}>
      {phase==="edit"?"Zatvori":"Nazad"}</Button>}
      endActions={phase==="edit" ? <Button type="button" disabled={!value.trim()} onClick={()=>setPhase("copy")}>Primeni na sve jezike</Button> :
        <Button type="button" disabled={phase==="sort"?!canSort:!changes.length}
          variant={phase==="copy" && replace?"danger":"default"} onClick={apply}>
          {phase==="sort"?"Potvrdi redosled":(replace?"Potvrdi zamenu":"Popuni prazna polja")+" ("+changes.length+")"}
        </Button>}/>
  </ModalLayout>;
}

export default function PortfolioWorkflow() {
  const manager = useCMEditViewDataManager();
  const [open,setOpen] = useState(false);
  if (manager.slug !== "api::team-member.team-member" || !manager.modifiedData) return null;
  const sections = Object.keys(groups).flatMap(group => {
    const {readable, writable} = portfolioAccess(manager, group);
    const available = (special[group] || ordinary).filter(field =>
      languages.some(lang=>writable(fieldFor(field,lang))));
    return available.length ? [{group,readable,writable,available}] : [];
  });
  if (!sections.length) return null;
  return <>
    <Button type="button" variant="secondary" onClick={()=>setOpen(true)}>Uredi portfolio</Button>
    {open && <><PortalLayer/><Panel manager={manager} sections={sections} close={()=>setOpen(false)}/></>}
  </>;
}
