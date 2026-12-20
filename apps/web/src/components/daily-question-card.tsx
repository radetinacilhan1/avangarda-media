"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  confirmedCounts, pollCopy, pollMarks, pollTotals, splitPollAnswer, voteCountLabel,
  type VoteAnswer, type VoteCounts,
} from "@/lib/daily-question";
import { withLang, type Lang } from "@/lib/i18n";
import styles from "./daily-question-card.module.css";

type DailyQuestionCardData = {
  id?: number;
  label: string;
  question: string;
  answerA: string;
  answerB: string;
  votesA: number;
  votesB: number;
  voteRound?: number;
  percentA?: number;
  percentB?: number;
  totalVotes?: number;
  href?: string;
  ctaLabel?: string;
  isActive?: boolean;
  author?: string;
  source?: string;
};

type DailyQuestionCardProps = {
  question: DailyQuestionCardData;
  lang: Lang;
};

const endpoint = "/api/daily-question/vote";

function storedAnswer(key: string): VoteAnswer | null {
  try {
    const value = window.localStorage.getItem(key);
    return value === "A" || value === "B" ? value : null;
  } catch {
    return null;
  }
}

function Marks({ counts }: { counts: VoteCounts }) {
  const ref = useRef<HTMLDivElement>(null);
  const [space, setSpace] = useState({ width: 0, gap: 0 });
  useEffect(() => {
    const row = ref.current;
    function measure() {
      setSpace({ width: row.clientWidth, gap: parseFloat(getComputedStyle(row).columnGap) || 0 });
    }
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    return () => observer.disconnect();
  }, []);

  const { count, first } = pollMarks(counts, space.width, space.gap);
  return (
    <div ref={ref} className={styles.marks} data-vote-marks="" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i key={index} className={index < first ? styles.first : undefined}
          style={{ animationDelay: `${index * Math.min(17, 1000 / count)}ms` }} />
      ))}
    </div>
  );
}

export function DailyQuestionCard({ question, lang }: DailyQuestionCardProps) {
  const storageKey = `avangarda-daily-question-vote:${question.id ?? question.question}:${question.voteRound ?? 1}`;
  return <Poll key={storageKey} question={question} lang={lang} storageKey={storageKey} />;
}

function Poll({ question, lang, storageKey }: DailyQuestionCardProps & { storageKey: string }) {
  const copy = pollCopy[lang];
  const id = useId();
  const [chosen, setChosen] = useState<VoteAnswer | null>(null);
  const [preview, setPreview] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const [counts, setCounts] = useState<VoteCounts>(() => ({ votesA: question.votesA, votesB: question.votesB }));
  const submitting = useRef(false);
  const confirmed = useRef(false);
  const returnFocus = useRef<VoteAnswer | null>(null);
  const choices = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const showResults = preview || !!chosen;

  useEffect(() => {
    const saved = storedAnswer(storageKey);
    if (saved) setChosen(saved);
    function sync(event: StorageEvent) {
      if (event.key === storageKey && (event.newValue === "A" || event.newValue === "B")) {
        setChosen(event.newValue);
      }
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);

  useEffect(() => {
    if (!showResults && !pending && returnFocus.current) {
      choices.current?.querySelector<HTMLButtonElement>(`[data-answer="${returnFocus.current}"]`)?.focus({ preventScroll: true });
      returnFocus.current = null;
    }
  }, [showResults, pending]);

  useEffect(() => {
    if (!showResults) return;
    if (confirmed.current) {
      result.current?.focus({ preventScroll: true });
      return;
    }
    const controller = new AbortController();
    async function refresh() {
      try {
        const response = await fetch(endpoint, { method: "GET", cache: "no-store", signal: controller.signal });
        if (!response.ok) return;
        const next = confirmedCounts((await response.json()).data, { id: question.id, voteRound: question.voteRound });
        if (next && !controller.signal.aborted && !confirmed.current) setCounts(next);
      } catch {
        // The server-rendered counts are still a valid snapshot of this round.
      }
    }
    void refresh();
    return () => controller.abort();
  }, [showResults, question.id, question.voteRound]);

  async function vote(answer: VoteAnswer) {
    if (showResults || submitting.current || confirmed.current || question.isActive === false) return;
    const saved = storedAnswer(storageKey);
    if (saved) {
      setChosen(saved);
      return;
    }
    submitting.current = true;
    setPending(true);
    setError(false);
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer })
      });
      if (!response.ok) throw new Error("Vote failed");
      const next = confirmedCounts((await response.json()).data, question);
      if (!next || !(answer === "A" ? next.votesA : next.votesB)) throw new Error("Unconfirmed vote");
      confirmed.current = true;
      setCounts(next);
      setChosen(answer);
      try {
        window.localStorage.setItem(storageKey, answer);
      } catch {
        // Keep the confirmed choice in memory when storage is unavailable.
      }
    } catch {
      returnFocus.current = answer;
      setError(true);
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  const { total, percentA, percentB } = pollTotals(counts);
  const answers = ([
    { key: "A", raw: question.answerA, percent: percentA, votes: counts.votesA },
    { key: "B", raw: question.answerB, percent: percentB, votes: counts.votesB },
  ] as const).map(answer => ({ ...answer, ...splitPollAnswer(answer.raw) }));
  const meta = [question.author?.trim(), question.source?.trim()].filter(Boolean).join(" / ");

  return (
    <section className={styles.frame} data-daily-question="" aria-labelledby={id} aria-busy={pending}>
      <div className={styles.poll}>
        <div className={styles.ink} aria-hidden="true" />
        <div className={styles.ink} aria-hidden="true" />
        <h2 className={styles.label}>{question.label}</h2>
        <h3 className={styles.question} id={id}>{question.question}</h3>
        <div className={styles.stage}>
          {!showResults && (
            <div ref={choices} className={styles.choices} role="group" aria-labelledby={id}>
              {answers.map(({ key, raw, label, detail }) => (
                <button key={key} type="button" className={styles.answer} data-answer={key}
                  aria-label={raw} onClick={() => vote(key)} disabled={pending || question.isActive === false}>
                  {label && <strong>{label}</strong>}
                  {detail && <span>{detail}</span>}
                  <i aria-hidden="true" />
                </button>
              ))}
            </div>
          )}
          <div ref={result} id={`${id}-results`} data-vote-results="" hidden={!showResults}
            tabIndex={-1} role="group" aria-labelledby={id} aria-live="polite">
            {showResults && (total ? (
              <>
                <div className={styles.summary}>
                  {answers.map(({ key, percent, label, votes }) => (
                    <div key={key} data-chosen={chosen === key || undefined}>
                      <bdi dir="ltr">{percent}%</bdi>
                      <span>{label}{label && " · "}<bdi>{votes}</bdi>
                        {chosen === key && <i aria-label={copy.selected} role="img">✓</i>}
                      </span>
                    </div>
                  ))}
                </div>
                <Marks counts={counts} />
                {answers.some(answer => answer.detail) && (
                  <div className={styles.details}>
                    {answers.map(({ key, detail }) => <span key={key}>{detail}</span>)}
                  </div>
                )}
              </>
            ) : <p>{copy.empty}</p>)}
          </div>
          {error && !showResults && <p role="alert">{copy.error}</p>}
          <div className={styles.count}>
            <span>{voteCountLabel(lang, total)}</span>
            {!chosen && (
              <>
                <i aria-hidden="true" />
                <button type="button" aria-controls={`${id}-results`} aria-expanded={preview}
                  disabled={pending} onClick={() => {
                    if (preview) returnFocus.current = "A";
                    setPreview(!preview);
                  }}>
                  {preview ? copy.back : copy.show}
                </button>
              </>
            )}
          </div>
          {meta && <div className={styles.meta}>{meta}</div>}
          {question.href && question.ctaLabel?.trim() && (
            <a className={styles.context} href={withLang(question.href, lang)}>{question.ctaLabel}</a>
          )}
        </div>
      </div>
    </section>
  );
}
