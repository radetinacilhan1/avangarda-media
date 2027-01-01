import { context, type Factory } from "./simulation";
import {
  getWaitingRoomDepartureIds,
  getWaitingRoomEnding,
  getWaitingRoomCopy,
  type WaitingRoomChoice,
  type WaitingRoomCopy,
  type WaitingRoomCounters,
  type WaitingRoomFlag,
  type WaitingRoomMeters,
  type WaitingRoomRequirement,
  type WaitingRoomStatusId,
} from "@/lib/waiting-room-interactive";

type GameStage = "intro" | "playing" | "result";

type LogEntry = {
  decisionId: string;
  choiceId: string;
  response: string;
  status: WaitingRoomStatusId;
  formalMovement: number;
  realMovement: number;
  elapsedTime: number;
  departed: string[];
};

type GameState = {
  stage: GameStage;
  phaseIndex: number;
  decisionIndex: number;
  caseIndex: number;
  meters: WaitingRoomMeters;
  counters: WaitingRoomCounters;
  status: WaitingRoomStatusId;
  formalMovement: number;
  realMovement: number;
  connection: number;
  patterns: number;
  receipts: number;
  concessions: number;
  flags: WaitingRoomFlag[];
  acceptedWeakSolution: boolean;
  caseProtected: boolean;
  caseAccepted: boolean;
  caseClosed: boolean;
  capacityToContinue: boolean;
  queueNumber: number;
  departed: string[];
  log: LogEntry[];
  lastChoice: WaitingRoomChoice | null;
};

type GameAction =
  | { type: "start"; caseIndex: number }
  | { type: "choose"; choice: WaitingRoomChoice; decisionId: string }
  | { type: "advance"; phaseCount: number; decisionCount: number }
  | { type: "restart" };

const initialMeters: WaitingRoomMeters = { patience: 100, dignity: 100, time: 0 };

const initialCounters: WaitingRoomCounters = {
  visits: 0,
  calls: 0,
  supplements: 0,
  redirects: 0,
  missedWorkdays: 0,
  proceduralResponses: 0,
  concreteInformation: 0,
  retellings: 0,
  writtenRequests: 0,
  withdrawals: 0,
  failedVisits: 0,
};

function createInitialState(): GameState {
  return {
    stage: "intro",
    phaseIndex: 0,
    decisionIndex: 0,
    caseIndex: 0,
    meters: initialMeters,
    counters: initialCounters,
    status: "received",
    formalMovement: 0,
    realMovement: 0,
    connection: 0,
    patterns: 0,
    receipts: 0,
    concessions: 0,
    flags: [],
    acceptedWeakSolution: false,
    caseProtected: false,
    caseAccepted: false,
    caseClosed: false,
    capacityToContinue: true,
    queueNumber: 12,
    departed: [],
    log: [],
    lastChoice: null,
  };
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

function mergeCounters(current: WaitingRoomCounters, delta: Partial<WaitingRoomCounters> = {}) {
  return Object.fromEntries(
    Object.entries(current).map(([key, value]) => [key, value + (delta[key as keyof WaitingRoomCounters] ?? 0)])
  ) as WaitingRoomCounters;
}

function reducer(state: GameState, action: GameAction): GameState {
  if (action.type === "start") {
    return { ...state, stage: "playing", caseIndex: action.caseIndex };
  }

  if (action.type === "restart") return createInitialState();

  if (action.type === "choose") {
    if (state.lastChoice) return state;
    const effect = action.choice.effect;
    const meters = {
      patience: clamp(state.meters.patience + effect.delta.patience),
      dignity: clamp(state.meters.dignity + effect.delta.dignity),
      time: Math.max(0, state.meters.time + effect.delta.time),
    };
    const counters = mergeCounters(state.counters, effect.counters);
    const newlyDeparted = getWaitingRoomDepartureIds(meters, counters, state.departed);
    const departed = [...state.departed, ...newlyDeparted];
    const queueAdvance = effect.queueAdvance ?? ((state.log.length + 1) % 3 === 0 ? 1 : 0);

    return {
      ...state,
      meters,
      counters,
      status: effect.status,
      formalMovement: state.formalMovement + effect.formalMovement,
      realMovement: state.realMovement + effect.realMovement,
      connection: Math.max(0, state.connection + (effect.connection ?? 0)),
      patterns: Math.max(0, state.patterns + (effect.patterns ?? 0)),
      receipts: Math.max(0, state.receipts + (effect.receipts ?? 0)),
      concessions: Math.max(0, state.concessions + (effect.concessions ?? 0)),
      flags: Array.from(new Set([...state.flags, ...(effect.flags ?? [])])),
      acceptedWeakSolution: state.acceptedWeakSolution || Boolean(effect.acceptedWeakSolution),
      caseProtected: state.caseProtected || Boolean(effect.caseProtected),
      caseAccepted: state.caseAccepted || Boolean(effect.caseAccepted),
      caseClosed: effect.caseClosed ?? state.caseClosed,
      capacityToContinue: effect.capacityToContinue ?? state.capacityToContinue,
      queueNumber: Math.min(46, state.queueNumber + queueAdvance),
      departed,
      lastChoice: action.choice,
      log: [
        ...state.log,
        {
          decisionId: action.decisionId,
          choiceId: action.choice.id,
          response: action.choice.response,
          status: effect.status,
          formalMovement: effect.formalMovement,
          realMovement: effect.realMovement,
          elapsedTime: meters.time,
          departed: newlyDeparted,
        },
      ],
    };
  }

  if (!state.lastChoice) return state;

  if (state.decisionIndex + 1 < action.decisionCount) {
    return { ...state, decisionIndex: state.decisionIndex + 1, lastChoice: null };
  }

  if (state.phaseIndex + 1 < action.phaseCount) {
    return { ...state, phaseIndex: state.phaseIndex + 1, decisionIndex: 0, lastChoice: null };
  }

  return { ...state, stage: "result", lastChoice: null };
}

function unit(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatWaitingRoomTime(days: number, copy: WaitingRoomCopy) {
  if (days <= 90) return unit(days, copy.timeUnits.dayOne, copy.timeUnits.dayMany);

  if (days < 730) {
    const months = Math.floor(days / 30);
    const remainingDays = days % 30;
    return remainingDays
      ? `${unit(months, copy.timeUnits.monthOne, copy.timeUnits.monthMany)}, ${unit(
          remainingDays,
          copy.timeUnits.dayOne,
          copy.timeUnits.dayMany
        )}`
      : unit(months, copy.timeUnits.monthOne, copy.timeUnits.monthMany);
  }

  const years = Math.floor(days / 365);
  const months = Math.floor((days % 365) / 30);
  return months
    ? `${unit(years, copy.timeUnits.yearOne, copy.timeUnits.yearMany)}, ${unit(
        months,
        copy.timeUnits.monthOne,
        copy.timeUnits.monthMany
      )}`
    : unit(years, copy.timeUnits.yearOne, copy.timeUnits.yearMany);
}

function getRequirementReason(
  requirement: WaitingRoomRequirement | undefined,
  state: GameState,
  copy: WaitingRoomCopy
) {
  if (!requirement) return "";
  if (requirement.minPatience !== undefined && state.meters.patience < requirement.minPatience)
    return copy.requirementLabels.patience;
  if (requirement.minDignity !== undefined && state.meters.dignity < requirement.minDignity)
    return copy.requirementLabels.dignity;
  if (requirement.minReceipts !== undefined && state.receipts < requirement.minReceipts)
    return copy.requirementLabels.receipts;
  if (requirement.minConnection !== undefined && state.connection < requirement.minConnection)
    return copy.requirementLabels.connection;
  if (requirement.minPatterns !== undefined && state.patterns < requirement.minPatterns)
    return copy.requirementLabels.patterns;
  if (requirement.anyFlags?.length && !requirement.anyFlags.some((flag) => state.flags.includes(flag)))
    return copy.requirementLabels.support;
  return "";
}

export const createWaiting: Factory = (lang, caseIndex) => {
  const c = getWaitingRoomCopy(lang);
  let state = reducer(createInitialState(), { type: "start", caseIndex });
  const phase = () => c.phases[state.phaseIndex];
  const question = () => phase().decisions[state.decisionIndex];
  const depart = (id: string) => c.people[id].departure;
  return {
    title: c.gameTitle,
    type: c.typeLabel,
    total: c.phases.flatMap((p) => p.decisions).length,
    start: c.startLabel,
    intro: [c.gameSubtitle, ...c.welcomeLines],
    cases: c.caseTypes,
    caseLabel: c.caseLabel,
    context: context(c),
    note: c.disclaimer,
    meters: () => [
      { label: c.timeLabel, value: state.meters.time, unit: c.timeUnits.dayMany },
      { label: c.patienceLabel, value: state.meters.patience },
      { label: c.dignityLabel, value: state.meters.dignity },
      { label: c.formalLabel, value: state.formalMovement },
      { label: c.realLabel, value: state.realMovement },
      { label: c.receiptsLabel, value: state.receipts },
      { label: c.connectionLabel, value: state.connection },
      { label: c.patternsLabel, value: state.patterns },
      { label: c.departuresLabel, value: state.departed.length },
      ...Object.entries(state.counters)
        .filter(([key]) => c.resultStats[key])
        .map(([key, value]) => ({ label: c.resultStats[key], value })),
    ],
    scene: () => ({
      queue: state.queueNumber,
      departed: state.departed,
      stamp: c.queueYourNumberLabel + " 47 · " + c.queueServingLabel + " " + state.queueNumber,
      reports: [
        {
          title: c.caseTypes[caseIndex],
          body: [c.statuses[state.status], formatWaitingRoomTime(state.meters.time, c)].join(" · "),
        },
        ...state.departed.map((id) => ({ title: c.people[id].label, body: depart(id) })),
      ],
    }),
    question() {
      const p = phase(),
        q = question();
      return {
        id: q.id,
        phase: p.label + " · " + p.title,
        prompt: q.prompt,
        body: [
          p.theme,
          p.scenario,
          q.detail,
          c.caseTypes[caseIndex] + " · " + c.statuses[state.status],
          c.monitorMessages[state.log.length % c.monitorMessages.length],
        ],
        choices: q.choices.map((a) => ({
          id: a.id,
          label: a.action,
          locked: getRequirementReason(a.requirement, state, c),
        })),
      };
    },
    apply(index) {
      const q = question(),
        choice = q.choices[index];
      const next = reducer(state, { type: "choose", choice, decisionId: q.id });
      state = reducer(next, {
        type: "advance",
        phaseCount: c.phases.length,
        decisionCount: phase().decisions.length,
      });
      return {
        tag: c.statuses[state.status],
        reaction: [choice.response, ...state.log.at(-1).departed.map(depart)],
      };
    },
    ending() {
      const id = getWaitingRoomEnding(state),
        end = c.endings[id];
      return { id, title: end.title, text: [end.eyebrow, end.copy, end.note] };
    },
  };
};
