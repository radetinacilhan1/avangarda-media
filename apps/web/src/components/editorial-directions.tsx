"use client";

import { useId, useRef, useState } from "react";
import { withLang, type Lang } from "@/lib/i18n";
import type { ShowcaseSection } from "@/lib/showcase-sections";
import s from "./editorial-pages.module.css";

type Direction = Pick<ShowcaseSection,"title"|"slug"|"href"|"ordinal"|"description">;
const open = { sr:"Otvori pravac", en:"Explore section", es:"Abrir sección", de:"Rubrik öffnen", fr:"Voir la rubrique", tr:"Bölümü aç", el:"Άνοιγμα ενότητας", ar:"افتح القسم" };
const positions = { sistem: "0% 0%", teren:"100% 0%", tisina:"0% 100%", kontra:"100% 100%" };

export function EditorialDirections({ sections, lang, title }: {sections: Direction[]; lang: Lang; title:string}) {
  const [active,setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const selected = sections[active] ?? sections[0];
  if (!selected) return null;
  return (
    <section className={s.directions} aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <div className={s.spread}>
        <div role="tablist" aria-label={title} ref={list} className={s.choices}>
          {sections.map((item, index) => (
            <button key={item.slug} type="button" id={id+item.slug} role="tab" aria-selected={selected===item}
              aria-controls={id+"-story"} tabIndex={selected===item?0:-1}
              onClick={()=>setActive(index)}
              onKeyDown={event=>{
                const forward = lang==="ar" ? -1 : 1;
                const step = {ArrowUp:-1,ArrowDown:1,ArrowRight:forward,ArrowLeft:-forward,Home:-index,End:sections.length-1-index}[event.key];
                if (step === undefined) return;
                event.preventDefault();
                const next=(index+step+sections.length)%sections.length;
                setActive(next);
                list.current?.querySelectorAll("button")[next]?.focus();
              }}>
              <small>{String(item.ordinal).padStart(2,"0")}</small>{item.title}
              <span aria-hidden="true">{selected===item && (lang==="ar"?"←":"→")}</span>
            </button>
          ))}
        </div>
        <div role="tabpanel" id={id+"-story"} aria-labelledby={id+selected.slug} className={s.story}>
          <div className={s.collage} aria-hidden="true" style={{backgroundPosition:positions[selected.slug]}} />
          <div>
            <p>{selected.description}</p>
            <a href={withLang(selected.href,lang)}>{open[lang]} <span aria-hidden="true">{lang==="ar"?"←":"→"}</span></a>
          </div>
        </div>
      </div>
    </section>
  );
}
