"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { withLang, type Lang } from "@/lib/i18n";
import { getInteractiveListingCopy } from "@/lib/interactive-listing";
import {
  games,
  replay,
  fork,
  compare,
  loadBook,
  newRun,
  alternatives,
  type Book,
  type Entry,
  type Factory,
  type GameId,
  type Meter,
  type Run,
} from "@/lib/simulation";
import labels from "@/lib/simulation-copy.json";
import { SimulationScene } from "./simulation-scene";
import styles from "./simulation.module.css";

const languages = {
  sr: "Srpski",
  en: "English",
  tr: "Türkçe",
  fr: "Français",
  de: "Deutsch",
  es: "Español",
  el: "Ελληνικά",
  ar: "العربية",
};
const pad = (value: number) => String(value).padStart(2, "0");
function Paragraphs({ items }: { items: string[] }) {
  return (
    <>
      {items.filter(Boolean).map((s, i) => (
        <p key={i}>{s}</p>
      ))}
    </>
  );
}

function Meters({
  lang,
  meters,
  before,
  compact = false,
}: {
  lang: Lang;
  meters: Meter[];
  before?: Meter[];
  compact?: boolean;
}) {
  return (
    <dl className={compact ? styles.meters : styles.diffs}>
      {meters.map(({ label, value, unit }, index) => {
        const old = before?.[index].value,
          delta = value - old;
        return (
          <div key={index}>
            <dt>{label}</dt>
            <dd>
              {old !== undefined && <bdi dir="ltr">{old.toLocaleString(lang)} → </bdi>}
              <bdi dir="ltr">{value.toLocaleString(lang)}</bdi>
              {unit && " " + unit}
              {old !== undefined && delta !== 0 && (
                <em dir="ltr">
                  {" "}
                  ({delta > 0 ? "+" : ""}
                  {delta.toLocaleString(lang)})
                </em>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Consequences({ entry, lang }: { entry: Entry; lang: Lang }) {
  return (
    <>
      {entry.tag && <strong className={styles.tag}>{entry.tag}</strong>}
      <Paragraphs items={entry.reaction} />
      <Meters lang={lang} meters={entry.after} before={entry.before} />
    </>
  );
}

export function SimulationPlayer({ id, lang: initialLang, create }: { id: GameId; lang: Lang; create: Factory }) {
  const [lang, setLanguage] = useState(initialLang);
  const t = labels[lang];
  const key = "avangarda:play:v1:" + id;
  const [book, setBook] = useState<Book>({ current: newRun() });
  const [loaded, setLoaded] = useState(false);
  const [temporary, setTemporary] = useState(false);
  const [name, setName] = useState("");
  const [journal, setJournal] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [folded, setFolded] = useState(false);
  const [focus, setFocus] = useState(-1);
  const [copyStatus, setCopyStatus] = useState("");
  const [canShare, setCanShare] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const openLog = useRef<HTMLButtonElement>(null);
  const guard = useRef(false);
  const { current: run, previous } = book;
  const play = useMemo(() => replay(create, lang, run), [create, lang, run]);
  const { entries, game, question: q, result, scene, meters } = play;
  const last = entries.at(-1),
    count = entries.length;
  const choices = useMemo(() => alternatives(create, lang, run, play), [create, lang, run, play]);
  const prior = useMemo(
    () => (previous && previous.caseIndex === run.caseIndex ? replay(create, lang, previous) : undefined),
    [create, lang, previous, run.caseIndex]
  );
  const diff = prior && run.done ? compare(previous, run) : undefined;
  const mainCount = id === "moc" || id === "cekaonica" ? 3 : 4;
  const shareText = result ? [game.title, result.title, ...result.text].join("\n\n") : "";
  const isRoom = id === "moc" || id === "neutralni-covek";

  useEffect(() => {
    try {
      setBook(loadBook(localStorage.getItem(key), create, initialLang));
    } catch {
      setTemporary(true);
    }
    setCanShare(Boolean(navigator.share));
    setLoaded(true);
    function sync() {
      try {
        const raw = localStorage.getItem(key);
        if (raw) setBook(loadBook(raw, create, initialLang));
      } catch {
        /* keep the current in-memory game */
      }
    }
    window.addEventListener("pageshow", sync);
    return () => window.removeEventListener("pageshow", sync);
  }, [key, create, initialLang]);

  useEffect(() => {
    if (!loaded) return;
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = game.title + " | Avangarda";
    if (location.pathname.split("/")[1] !== lang) {
      history.replaceState(history.state, "", withLang("/interaktivno/" + id, lang) + location.search);
    }
    setCopyStatus("");
  }, [lang, game.title, id, loaded]);

  useEffect(() => {
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (journal) {
        setJournal(false);
        openLog.current?.focus();
      } else if (expanded) setExpanded(false);
      else if (focus >= 0) setFocus(-1);
      else if (folded) setFolded(false);
    }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [expanded, focus, journal, folded]);

  useEffect(() => {
    if (!loaded) return;
    const viewport = window.visualViewport;
    const update = () => panel.current?.closest("main")?.style.setProperty("--visible", viewport.height + "px");
    if (!viewport) return;
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, [loaded]);

  useEffect(() => {
    guard.current = false;
    if (!panel.current) return;
    panel.current.scrollTop = 0;
    if (run.started || journal)
      panel.current.querySelector<HTMLElement>("[data-heading]")?.focus({ preventScroll: true });
  }, [run, journal, focus]);

  function save(next: Book) {
    if (!loaded || guard.current) return;
    guard.current = true;
    setBook(next);
    setCopyStatus("");
    setFocus(-1);
    setJournal(false);
    setExpanded(false);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }
  function update(change: Partial<Run>) {
    save({ ...book, current: { ...run, ...change } });
  }
  function choose(choice: string) {
    if (
      !run.started ||
      run.feedback ||
      !q ||
      journal ||
      run.done ||
      !q.choices.some((o) => o.id === choice && !o.locked)
    )
      return;
    update({ moves: [...run.moves, { decision: q.id, choice }], feedback: true });
  }
  function restart() {
    if (!run.done) return;
    setName("");
    save({ previous: run, current: { ...newRun(), caseIndex: run.caseIndex, female: run.female } });
  }
  function select(n: number) {
    setExpanded(false);
    setFocus(n);
  }
  async function copyConclusion() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopyStatus("ok");
    } catch {
      setCopyStatus("manual");
    }
  }
  const kicker = (s: string) => <div className={styles.kicker}>{s}</div>;
  const heading = (s: string, big = false) => (
    <h2 className={big ? styles.big : undefined} tabIndex={-1} data-heading="">
      {s}
    </h2>
  );
  const timeline = (
    <section className={styles.journal} data-journal="">
      {journal ? heading(t.road) : <h3>{t.road}</h3>}
      <p>{t.fork}</p>
      {entries.map((e, i) => (
        <article key={e.question.id}>
          {kicker(pad(i + 1) + " / " + e.question.phase)}
          <h4>{e.question.prompt}</h4>
          <strong>{e.choice.label}</strong>
          <Consequences entry={e} lang={lang} />
          <button className={styles.lineButton} data-fork={i} onClick={() => save(fork(book, i))}>
            {t.rewind} ↗
          </button>
        </article>
      ))}
    </section>
  );
  const archive = (
    <>
      {scene.reports?.map((r, i) => (
        <details key={i} className={styles.reading} open={run.done}>
          <summary>{r.title}</summary>
          <p>{r.body}</p>
        </details>
      ))}
      {scene.topics?.map((r, i) => (
        <details key={"topic" + i} className={styles.reading}>
          <summary>{r.title}</summary>
          <p>{r.body}</p>
        </details>
      ))}
    </>
  );
  return (
    <main
      className={styles.shell}
      data-simulation={id}
      data-ready={loaded}
      dir={lang === "ar" ? "rtl" : "ltr"}
      lang={lang}
      data-expanded={expanded ? "yes" : "no"}
      data-folded={folded ? "yes" : "no"}
    >
      <header className={styles.bar}>
        <a
          href={withLang("/interaktivno", lang) + "#game-" + id}
          aria-label={t.back}
          title={t.back}
          data-exit=""
          className={styles.square}
        >
          ×
        </a>
        <div className={styles.identity}>
          <small>
            {t.game} / {pad(games.indexOf(id) + 1)}
          </small>
          <h1>{game.title}</h1>
        </div>
        <bdi className={styles.count} dir="ltr">
          {pad(count)} / {pad(game.total)}
        </bdi>
        {count > 0 && !run.done && !expanded && (
          <button
            ref={openLog}
            data-open-journal=""
            title={t.road}
            aria-label={journal ? t.close : t.road}
            aria-expanded={journal}
            onClick={() => setJournal(!journal)}
          >
            {journal ? "×" : "☷"} <span>{t.road}</span>
          </button>
        )}
        <button
          data-expand=""
          className={styles.square}
          title={expanded ? t.panel : t.mapFull}
          aria-label={expanded ? t.panel : t.mapFull}
          aria-pressed={expanded}
          onClick={() => {
            setExpanded(!expanded);
            setFolded(false);
          }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            aria-hidden="true"
          >
            <path
              d={
                expanded
                  ? "M2 8H8V2 M22 8H16V2 M2 16H8V22 M22 16H16V22"
                  : "M3 9V3H9 M15 3H21V9 M3 15V21H9 M15 21H21V15"
              }
            />
          </svg>
        </button>
        <select
          data-lang=""
          aria-label={t.language}
          dir="ltr"
          value={lang}
          onChange={(e) => setLanguage(e.target.value as Lang)}
        >
          {Object.entries(languages).map(([l, title]) => (
            <option key={l} value={l} lang={l} title={title}>
              {l.toUpperCase()}
            </option>
          ))}
        </select>
      </header>
      <div className={styles.stage}>
        <div className={styles.viewport} data-scene="">
          <SimulationScene {...{ play, id, lang, run, name, focus, select }} paused={folded && !expanded} />
        </div>
        {!expanded && (
          <button
            className={styles.collapse}
            aria-label={folded ? t.show : t.collapse}
            title={folded ? t.show : t.collapse}
            aria-pressed={folded}
            onClick={() => setFolded(!folded)}
          >
            {folded ? "⌄" : "⌃"}
          </button>
        )}
        <div ref={panel} className={styles.panel} data-play-panel="" tabIndex={0} aria-label={game.title}>
          <div className={styles.inside}>
            {temporary && <p role="status">{t.temporary}</p>}
            {journal ? (
              timeline
            ) : !run.started ? (
              <>
                {kicker(getInteractiveListingCopy(lang, id).formatLabel + " / " + game.total + " · " + t.progress)}
                {heading(game.title, true)}
                <Paragraphs items={game.intro} />
                {isRoom && (
                  <p className={styles.tip}>
                    {t.walk} · <bdi>W A S D</bdi>
                  </p>
                )}
                {id === "rogozna" && <p className={styles.tip}>{t.route}</p>}
                {id === "moc" && (
                  <>
                    <label>
                      {t.name}
                      <input
                        maxLength={18}
                        autoComplete="off"
                        value={name}
                        placeholder="Alex"
                        onChange={(e) => setName(e.target.value)}
                        onFocus={(e) => e.target.scrollIntoView({ block: "nearest" })}
                      />
                    </label>
                    <div className={styles.pair}>
                      {[false, true].map((f) => (
                        <button
                          key={String(f)}
                          disabled={!loaded}
                          aria-pressed={run.female === f}
                          onClick={() => update({ female: f })}
                        >
                          {f ? t.female : t.male}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {game.cases && (
                  <label>
                    {game.caseLabel}
                    <select
                      data-case=""
                      value={run.caseIndex}
                      disabled={!loaded}
                      onChange={(e) => update({ caseIndex: Number(e.target.value) })}
                    >
                      {game.cases.map((v, i) => (
                        <option key={i} value={i}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {id === "algoritam" && <p className={styles.tip}>{t.sample}</p>}
                <button
                  className={styles.primary}
                  data-start=""
                  disabled={!loaded}
                  onClick={() => update({ started: true })}
                >
                  {id === "algoritam" ? t.login + " @avangarda" : game.start} <span>→</span>
                </button>
                <small>{t.fiction}</small>
              </>
            ) : run.done ? (
              <div data-outcome={result.id}>
                {kicker(t.end)}
                {heading(result.title)}
                <Paragraphs items={result.text} />
                <div className={styles.pair}>
                  <button onClick={restart} data-restart="">
                    {t.again}
                  </button>
                  <button onClick={copyConclusion}>{copyStatus === "ok" ? t.copied : t.copyEnd}</button>
                  {canShare && (
                    <button
                      onClick={() => navigator.share({ text: shareText, url: location.href }).catch(() => {})}
                    >
                      {t.share}
                    </button>
                  )}
                </div>
                {copyStatus === "manual" && (
                  <label>
                    {t.manual}
                    <textarea readOnly value={shareText} onFocus={(e) => e.target.select()} />
                  </label>
                )}
                {game.cases && <p className={styles.tip}>{game.cases[run.caseIndex]}</p>}
                {prior && (
                  <section className={styles.compare} data-compare="">
                    {kicker(t.before)}
                    <h3>{prior.result.title}</h3>
                    <Paragraphs items={prior.result.text} />
                    {kicker(t.now)}
                    <h3>{result.title}</h3>
                    {diff === -1 ? (
                      <p>{t.same}</p>
                    ) : (
                      <>
                        {prior.result.id === result.id && <p>{t.sameResult}</p>}
                        <strong>
                          {t.first} · {pad(diff + 1)}
                        </strong>
                        <p>
                          {prior.entries[diff].choice.label} → {entries[diff].choice.label}
                        </p>
                      </>
                    )}
                    <small>
                      {t.before} → {t.now}
                    </small>
                  </section>
                )}
                <Meters lang={lang} meters={meters} before={prior?.meters} />
                {id === "rogozna" && (
                  <p className={styles.tip}>
                    {t.past} · 5% → {t.nowMap} · {meters[2].value}%
                  </p>
                )}
                {choices.length > 0 && (
                  <section className={styles.keys}>
                    <h3>{t.keys}</h3>
                    <p>{t.alternative}</p>
                    {choices.map((a) => (
                      <button key={a.index} onClick={() => save(fork(book, a.index))}>
                        <strong>
                          {pad(a.index + 1)} · {entries[a.index].choice.label}
                        </strong>
                        <span>
                          {a.action} → {a.outcome}
                        </span>
                      </button>
                    ))}
                  </section>
                )}
                {archive}
                {timeline}
                <section id="sta-se-desilo">
                  {game.context.map((c, i) => (
                    <div key={i}>
                      <h3>{c.title}</h3>
                      <p>{c.body}</p>
                    </div>
                  ))}
                  <p>{game.note}</p>
                </section>
                <button className={styles.primary} onClick={restart}>
                  {t.newGame} →
                </button>
              </div>
            ) : (
              <>
                <Meters compact lang={lang} meters={meters.slice(0, scene.hideCapacity ? 3 : mainCount)} />
                {run.feedback ? (
                  <div data-feedback="">
                    {kicker(t.cause + " / " + pad(count))}
                    {heading(last.choice.label)}
                    <Consequences entry={last} lang={lang} />
                    <button
                      className={styles.primary}
                      data-next=""
                      onClick={() => update({ feedback: false, done: !!result })}
                    >
                      {result ? t.final : t.feedback} →
                    </button>
                  </div>
                ) : (
                  <>
                    {kicker(q.phase)}
                    {heading(q.prompt)}
                    <Paragraphs items={q.body} />
                    {id === "rogozna" && <p className={styles.tip}>{t.route}</p>}
                    {focus >= 0 && (
                      <button className={styles.lineButton} onClick={() => select(-1)}>
                        ← {t.allActs}
                      </button>
                    )}
                    <div className={styles.options} data-decision={q.id}>
                      {q.choices.map((o, i) =>
                        focus >= 0 && o.location !== focus ? null : (
                          <button
                            key={o.id}
                            data-choice={o.id}
                            data-emphasis={o.emphasis}
                            data-offset={o.offset}
                            disabled={!!o.locked}
                            onClick={() => choose(o.id)}
                          >
                            <bdi>{pad(i + 1)}</bdi>
                            <span>
                              <strong>{o.label}</strong>
                              {o.detail && (
                                <small>
                                  {o.location !== undefined && pad(o.location + 1) + " · "}
                                  {o.detail}
                                </small>
                              )}
                              {o.locked && <small>{o.locked}</small>}
                            </span>
                          </button>
                        )
                      )}
                    </div>
                  </>
                )}
                {archive}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
