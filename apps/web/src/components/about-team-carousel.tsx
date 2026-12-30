"use client";

import { useEffect, useRef, useState } from "react";
import { EditorialPhoto } from "./editorial-photo";
import styles from "./about-newsroom.module.css";

type Person = {
  slug: string;
  name: string;
  role: string;
  photo?: string;
  shortBio: string;
  longBio?: string;
  href?: string;
};

export function TeamPhoto({ name, photo, eager }: Pick<Person, "name" | "photo"> & { eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  if (!photo || broken) {
    return <span role="img" aria-label={name} className={styles.initials}>
      {name.split(/\s+/).map(word => word[0]).slice(0, 2).join("")}
    </span>;
  }
  return <EditorialPhoto src={photo} alt={name} loading={eager ? "eager" : "lazy"} onError={() => setBroken(true)}/>;
}

const pad = (num: number) => String(num).padStart(2, "0");

function Portrait({ person, index, total }: { person: Person; index: number; total: number }) {
  return (
    <a className={styles.portrait} href={person.href || "#osoba-" + person.slug}>
      <TeamPhoto name={person.name} photo={person.photo}/>
      <span className={styles.count}>
        <bdi dir="ltr">{pad(index + 1)} / {pad(total)}</bdi>
        <span>Avangarda</span>
      </span>
    </a>
  );
}

export function AboutPortraits({ members, portfolioLabel, bioLabel }: {
  members: Person[]; portfolioLabel: string; bioLabel: string;
}) {
  const [active, setActive] = useState(0);
  const anchor = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const portrait = anchor.current;
    const biographies = list.current;
    if (!portrait || !biographies) return;
    const header = document.querySelector<HTMLElement>("header.site-header");
    const page = biographies.closest("main");
    const articles = Array.from(biographies.children);
    let frame = 0;
    // The reading line stays inside the pinned portrait, even with a long
    // biography or when the end of the list pushes the portrait upwards.
    const sync = () => {
      frame = 0;
      const rect = portrait.getBoundingClientRect();
      if (!rect.height) return;
      const line = rect.top + rect.height * .45;
      const index = articles.findIndex(el => el.getBoundingClientRect().bottom > line);
      setActive(index < 0 ? articles.length - 1 : index);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(sync); };
    const resize = new ResizeObserver(() => {
      if (header) page?.style.setProperty("--masthead-height", header.offsetHeight + "px");
      request();
    });
    if (header) resize.observe(header);
    resize.observe(portrait);
    articles.forEach(el => resize.observe(el));
    window.addEventListener("scroll", request, { passive: true });
    request();
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", request);
      cancelAnimationFrame(frame);
    };
  }, [members]);

  const selected = members[active] || members[0];
  if (!selected) return null;
  return (
    <div className={styles.wall}>
      <div className={styles.anchor} ref={anchor} data-portrait={selected.slug}>
        <Portrait key={selected.slug} person={selected} index={active} total={members.length}/>
        <div className={styles.minis}>
          {members.map((member, i) => (
            <a key={member.slug} aria-current={active === i ? "location" : undefined}
              href={"#osoba-" + member.slug} title={member.name}>
              <TeamPhoto name={member.name} photo={member.photo}/>
            </a>
          ))}
        </div>
      </div>
      <div ref={list} className={styles.bios}>
        {members.map((person, i) => (
          <article key={person.slug} id={"osoba-" + person.slug} tabIndex={-1}
            data-person={person.slug} data-current={i === active || undefined}>
            <div className={styles.inline}>
              <Portrait person={person} index={i} total={members.length}/>
            </div>
            <div>
              <span className={styles.cap}>{person.role}</span>
              <h3>{person.name}</h3>
              <p>{person.shortBio}</p>
              <div className={styles.links}>
                {person.href && <a href={person.href}>{portfolioLabel}</a>}
                {person.longBio && person.longBio !== person.shortBio && (
                  <details>
                    <summary>{bioLabel}</summary>
                    <p>{person.longBio}</p>
                  </details>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
