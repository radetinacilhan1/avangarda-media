"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import type { GameId, Play, Run, Scene } from "@/lib/simulation";
import labels from "@/lib/simulation-copy.json";
import { drawChamber, drawWaiting, drawAtlas, spots } from "./simulation-art";
import styles from "./simulation.module.css";

type Props = {
  id: GameId;
  play: Play;
  run: Run;
  lang: Lang;
  name: string;
  focus: number;
  select: (index: number) => void;
  paused: boolean;
};
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function Feed({ scene, lang }: { scene: Scene; lang: Lang }) {
  const [index, setIndex] = useState(0);
  const posts = scene.posts,
    post = posts[index] || posts[0],
    t = labels[lang];
  function turn(shift: number) {
    setIndex((index + shift + posts.length) % posts.length);
  }
  return (
    <div className={styles.network}>
      <div className={styles.post}>
        <div className={styles.postHead}>
          <b>
            Krug<span>.</span>
          </b>
          <bdi dir="ltr">@avangarda</bdi>
        </div>
        <div
          className={styles.photo}
          style={{
            backgroundImage:
              post.image === "river-pollution"
                ? "linear-gradient(150deg,#527d60 18%,#1d3e30 28%,#7fa7a9 30%,#3d695b 70%,#213f31 72%)"
                : "url(/assets/interaktivno/krug/" + post.image + ".webp)",
          }}
        >
          {post.image === "river-pollution" && (
            <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <path fill="#34503d" d="M0 75L90 19 173 75 300 20 400 80V240H0Z" />
              <path fill="#769b94" d="M180 75Q35 110 230 144T0 240H400Q392 171 243 132T230 75Z" />
              <g fill="#b7b5a3">
                <path d="M220 82V53H325V82ZM250 54V9H262V54ZM295 54V24H304V54Z" />
              </g>
              <path d="M270 77v18l-47 10" fill="none" stroke="#181c19" strokeWidth="13" />
              <path
                d="M223 105Q151 111 296 161T106 230"
                fill="none"
                stroke="#a38040"
                opacity=".64"
                strokeWidth="15"
              />
            </svg>
          )}
          <small>{post.status}</small>
          <strong>{post.title}</strong>
        </div>
        <div className={styles.stats}>
          {post.stats.map((m) => (
            <span key={m.label}>
              <b>{m.value.toLocaleString(lang)}</b>
              {m.label}
            </span>
          ))}
        </div>
      </div>
      {post.event && <p>{post.event}</p>}
      {posts.length > 1 && (
        <div className={styles.turn} dir="ltr">
          <button aria-label={t.prev} onClick={() => turn(-1)}>
            ←
          </button>
          <span dir="auto">{index ? index + " / " + (posts.length - 1) : scene.stamp}</span>
          <button aria-label={t.next} onClick={() => turn(1)}>
            →
          </button>
        </div>
      )}
    </div>
  );
}

export function SimulationScene({ id, play, run, lang, name, focus, select, paused }: Props) {
  const t = labels[lang],
    canvas = useRef<HTMLCanvasElement>(null);
  const [past, setPast] = useState(false);
  const [angle, setAngle] = useState(id === "moc" ? 0.53 : -0.53);
  const walker = useRef({ from: [0, 1.62], to: [0, 1.62], start: -5000, step: 0 });
  const [motion, move] = useState(0);
  const isRoom = id === "moc" || id === "neutralni-covek";
  const { scene, entries, meters } = play;
  const count = entries.length;
  const last = entries.at(-1);
  const lastIndex = last?.question.choices.findIndex((o) => o.id === last.choice.id) ?? -1;
  const destinations = useMemo(
    () => (run.started && !run.feedback && !run.done ? play.question?.choices.map((c) => c.location) ?? [] : []),
    [run, play]
  );
  useEffect(() => setPast(false), [count, run.feedback]);
  const walk = useCallback(
    (x: number, y: number) => {
      const v = clamp(y, -0.55, 2.82),
        limit = id === "moc" ? (v > 2.3 ? 3.62 : 1.23) : v > 0.78 ? 3 : 1;
      const w = walker.current,
        now = performance.now(),
        progress = clamp((now - w.start) / 930, 0, 1);
      w.from = w.from.map((a, i) => a + (w.to[i] - a) * progress);
      w.to = [clamp(x, -limit, limit), v];
      w.start = now;
      move((n) => n + 1);
    },
    [id]
  );
  useEffect(() => {
    if (!isRoom || paused || run.done) return;
    function key(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey || (e.target as Element)?.closest("input,select,textarea,dialog"))
        return;
      const {
        to: [x, y],
      } = walker.current;
      const offsets = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code];
      if (offsets) {
        e.preventDefault();
        walk(x + offsets[0] * 0.4, y + offsets[1] * 0.4);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [isRoom, paused, run.done, walk]);

  useEffect(() => {
    const el = canvas.current;
    if (!el || paused) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const w = walker.current;
    if (w.step !== count) {
      w.from = w.to;
      w.to =
        lastIndex < 0
          ? [0, 1.62]
          : [
              [-0.58, -0.35],
              [0.7, 0.44],
              [0.1, 2.24],
              [-0.44, 1.37],
              [1, 1.72],
            ][lastIndex % 5];
      w.start = performance.now();
      w.step = count;
    }
    let frame = 0,
      painted = 0;
    function paint(now: number) {
      cancelAnimationFrame(frame);
      if (document.hidden || !el.clientWidth || !el.clientHeight) return;
      const compact = el.clientWidth < 600;
      if (!reduced.matches && (now - w.start < 1520 || (!compact && !run.done)))
        frame = requestAnimationFrame(paint);
      if (now && painted && now - painted < (now - w.start < 1510 ? 31 : 75)) return;
      painted = now;
      const width = el.clientWidth,
        height = el.clientHeight,
        dpr = Math.min(devicePixelRatio, compact ? 1.35 : 1.65);
      if (el.width !== Math.round(width * dpr) || el.height !== Math.round(height * dpr)) {
        el.width = Math.round(width * dpr);
        el.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const time = reduced.matches ? 0 : now,
        walkAt = reduced.matches ? -6000 : w.start;
      if (isRoom)
        drawChamber(ctx, width, height, time, {
          angle,
          previous: w.from,
          target: w.to,
          night: id === "neutralni-covek",
          walkAt,
          idx: count,
          last: lastIndex,
          compliance: meters[2].value,
          community: scene.community,
          female: run.female,
        });
      if (id === "cekaonica")
        drawWaiting(ctx, width, height, time, {
          walkAt,
          queue: scene.queue,
          departed: scene.departed,
          day: meters[0].value,
        });
      if (id === "rogozna")
        drawAtlas(ctx, width, height, time, {
          walkAt,
          damage: past ? 5 : meters[2].value,
          visits: past ? [] : scene.visits,
          points: past ? [] : destinations,
          focus,
        });
    }
    const redraw = () => {
      painted = 0;
      paint(performance.now());
    };
    const observer = new ResizeObserver(redraw);
    observer.observe(el);
    document.addEventListener("visibilitychange", redraw);
    reduced.addEventListener("change", redraw);
    redraw();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", redraw);
      reduced.removeEventListener("change", redraw);
    };
  }, [play, run, id, angle, past, focus, paused, motion, isRoom, count, lastIndex, meters, scene, destinations]);

  if (id === "algoritam") return <Feed scene={scene} lang={lang} key={count} />;
  const stamp = run.started && (id === "moc" ? name : scene.stamp);
  return (
    <>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect(),
            x = e.clientX - box.left,
            y = e.clientY - box.top;
          if (isRoom) {
            const sc = Math.min(box.width / 12.05, box.height / 9.54),
              a = (x - box.width / 2) / sc,
              b = (y - box.height * 0.638) / sc / 0.49;
            walk(a * Math.cos(angle) + b * Math.sin(angle), b * Math.cos(angle) - a * Math.sin(angle));
          } else if (id === "rogozna" && !past) {
            const scale = Math.min(box.width / 464, box.height / 322);
            const distances = spots.map(([u, v], index) =>
              destinations.includes(index)
                ? Math.hypot((u - 230) * scale + box.width / 2 - x, (v - 160) * scale + box.height / 2 - y)
                : Infinity
            );
            const distance = Math.min(...distances);
            if (distance <= Math.max(24, 22 * scale)) select(distances.indexOf(distance));
          }
        }}
      />
      {stamp && <bdi className={styles.stamp}>{stamp}</bdi>}
      {isRoom && (
        <div className={styles.turn} dir="ltr">
          <button onClick={() => setAngle((a) => a - 0.32)} aria-label={t.drag + " · " + t.prev}>
            ←
          </button>
          <span dir="auto">{t.drag}</span>
          <button onClick={() => setAngle((a) => a + 0.32)} aria-label={t.drag + " · " + t.next}>
            →
          </button>
        </div>
      )}
      {id === "rogozna" && !!count && (
        <button className={styles.era} onClick={() => setPast((value) => !value)} aria-pressed={past}>
          {past ? t.nowMap : t.past} · {past ? meters[2].value : 5}%
        </button>
      )}
    </>
  );
}
