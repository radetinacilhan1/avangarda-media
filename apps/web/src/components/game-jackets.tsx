"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { InteractiveSlug } from "@/lib/interactive-listing";
import styles from "./interactive-listing.module.css";

type Game = {
  slug: InteractiveSlug;
  number: string;
  formatLabel: string;
  href: string;
  title: string;
  duration: string;
  question: string;
};

function inProgress({ slug }: Game) {
  try {
    const current = JSON.parse(localStorage.getItem(`avangarda:play:v1:${slug}`) || "null")?.current;
    return current?.started === true && !current.done;
  } catch {
    return false;
  }
}

export function GameJackets({ games, play, resume }: { games: Game[]; play: string; resume: string }) {
  const [active, setActive] = useState<InteractiveSlug[]>([]);
  useEffect(() => {
    const refresh = () => setActive(games.filter(inProgress).map(game => game.slug));
    const restore = () => {
      refresh();
      const target = location.hash.slice(1) || history.state?.jacket;
      const game = games.find(({ slug }) => target === "game-" + slug || target === slug);
      if (!game) return;
      const link = document.getElementById("game-" + game.slug);
      if (!link) return;
      link.focus({ preventScroll: true });
      const box = link.getBoundingClientRect();
      if (box.bottom < 160 || box.top >= window.innerHeight || location.hash) {
        link.scrollIntoView({ block: "center", behavior: "instant" });
      }
    };
    restore();
    window.addEventListener("pageshow", restore);
    window.addEventListener("hashchange", restore);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("hashchange", restore);
      window.removeEventListener("storage", refresh);
    };
  }, [games]);

  return <div className={styles.jackets}>
    {games.map((game, i) => (
      <a key={game.slug} className={styles.cover} href={game.href} id={"game-" + game.slug}
        onClick={event => {
          if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
          history.replaceState({ ...history.state, jacket: game.slug }, "", location.pathname + location.search);
        }}>
        <Image className={styles.art} src={`/assets/interaktivno/jackets/${game.slug}.webp`}
          alt="" width={553} height={459} unoptimized priority={i === 0} />
        <div className={styles.meta}><bdi>{game.number}</bdi> {game.duration}</div>
        <div className={styles.caption}>
          <span className={styles.format}>{game.formatLabel}</span>
          <h2>{game.title}</h2>
          <p>{game.question}</p>
          <span className={styles.action}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="M3 1.5 12 7 3 12.5Z"/></svg>
            {active.includes(game.slug) ? resume : play}
          </span>
        </div>
      </a>
    ))}
  </div>;
}
