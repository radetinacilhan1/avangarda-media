import type { Lang } from "@/lib/i18n";

export const games = ["moc", "neutralni-covek", "cekaonica", "algoritam", "rogozna"] as const;
export type GameId = (typeof games)[number];
export type Move = { decision: string; choice: string };
export type Run = {
  moves: Move[];
  caseIndex: number;
  female: boolean;
  started: boolean;
  feedback: boolean;
  done: boolean;
};
export type Book = { current: Run; previous?: Run };
export type Choice = {
  id: string;
  label: string;
  detail?: string;
  locked?: string;
  emphasis?: boolean;
  offset?: boolean;
  location?: number;
};
export type Question = {
  id: string;
  phase: string;
  prompt: string;
  body: string[];
  choices: Choice[];
};
export type Result = { id: string; title: string; text: string[] };
export type Meter = { label: string; value: number; unit?: string };
export type Reading = { title: string; body: string };
export type Scene = {
  community?: number;
  queue?: number;
  departed?: string[];
  visits?: number[];
  sites?: string[];
  topics?: Reading[];
  reports?: Reading[];
  stamp?: string;
  hideCapacity?: boolean;
  posts?: Array<{ image: string; title: string; status: string; stats: Meter[]; event?: string }>;
};

export type Simulation = {
  title: string;
  type: string;
  intro: string[];
  start: string;
  total: number;
  cases?: string[];
  caseLabel?: string;
  context: Reading[];
  note: string;
  meters(): Meter[];
  scene(): Scene;
  question(): Question;
  apply(index: number): { reaction: string[]; tag?: string };
  ending(): Result;
};
export type Factory = (lang: Lang, caseIndex: number) => Simulation;
export type Entry = {
  question: Question;
  choice: Choice;
  tag?: string;
  reaction: string[];
  before: Meter[];
  after: Meter[];
};

export const newRun = (): Run => ({
  caseIndex: 0,
  female: true,
  moves: [],
  done: false,
  started: false,
  feedback: false,
});

// Only stable identifiers are saved. Each replay starts with a fresh engine and resolves
// conditional choices against the prefix, never against stats from a later turn.
export function replay(create: Factory, lang: Lang, run: Run) {
  const game = create(lang, run.caseIndex);
  if (!Number.isInteger(run.caseIndex) || run.caseIndex < 0 || run.caseIndex >= (game.cases?.length ?? 1))
    throw Error("Invalid case");
  if (!Array.isArray(run.moves) || run.moves.length > game.total) throw Error("Invalid path");
  const entries: Entry[] = [];
  for (const move of run.moves) {
    const q = game.question();
    const i = q.choices.findIndex((c) => c.id === move.choice);
    if (move.decision !== q.id || i < 0 || q.choices[i].locked) throw Error("Unavailable move");
    const before = game.meters();
    const change = game.apply(i);
    entries.push({ question: q, choice: q.choices[i], before, ...change, after: game.meters() });
  }
  const complete = entries.length === game.total;
  return {
    game,
    entries,
    meters: game.meters(),
    scene: game.scene(),
    question: complete ? undefined : game.question(),
    result: complete ? game.ending() : undefined,
  };
}
export type Play = ReturnType<typeof replay>;

// Keep every other move fixed. If a later choice would become unavailable,
// that path cannot be evidence for a different ending.
export function alternatives(create: Factory, lang: Lang, run: Run, play: Play) {
  if (!run.done || !play.result) return [];
  return play.entries.flatMap(({ question, choice }, index) => {
    for (const option of question.choices) {
      if (option.locked || option.id === choice.id) continue;
      const moves = run.moves.slice();
      moves[index] = { decision: question.id, choice: option.id };
      try {
        const other = replay(create, lang, { ...run, moves });
        if (other.result.id !== play.result.id) {
          return [{ index, action: option.label, outcome: other.result.title }];
        }
      } catch (e) {
        if (!(e instanceof Error) || e.message !== "Unavailable move") throw e;
      }
    }
    return [];
  });
}

export function fork(book: Book, index: number): Book {
  if (index < 0 || index >= book.current.moves.length) return book;
  return {
    previous: book.current.done ? book.current : book.previous,
    current: { ...book.current, moves: book.current.moves.slice(0, index), feedback: false, done: false },
  };
}

export function compare(a: Run, b: Run) {
  if (!a.done || !b.done || a.caseIndex !== b.caseIndex || a.moves.length !== b.moves.length) return;
  return a.moves.findIndex((m, i) => b.moves[i].decision !== m.decision || b.moves[i].choice !== m.choice);
}

export function loadBook(raw: string | null, create: Factory, lang: Lang): Book {
  function read(run: Run) {
    try {
      if (
        !run?.started ||
        typeof run.female !== "boolean" ||
        typeof run.feedback !== "boolean" ||
        typeof run.done !== "boolean"
      )
        return;
      const { result } = replay(create, lang, run);
      if (run.done !== Boolean(result && !run.feedback) || (run.feedback && !run.moves.length)) return;
      return {
        started: true,
        female: run.female,
        moves: run.moves.map(({ decision, choice }) => ({ decision, choice })),
        caseIndex: run.caseIndex,
        done: run.done,
        feedback: run.feedback,
      };
    } catch {
      return;
    }
  }
  let saved: Partial<Book> = {};
  try {
    saved = JSON.parse(raw || "{}") ?? {};
  } catch {
    /* obsolete local data */
  }
  const previous = saved.previous?.done && read(saved.previous);
  return { current: read(saved.current) ?? newRun(), previous: previous || undefined };
}

export function context(copy: {
  contextTitle: string;
  contextIntro: string;
  contextCards: { title: string; copy?: string; body?: string }[];
}): Reading[] {
  return [
    { title: copy.contextTitle, body: copy.contextIntro },
    ...copy.contextCards.map((c) => ({ title: c.title, body: c.body ?? c.copy })),
  ];
}
