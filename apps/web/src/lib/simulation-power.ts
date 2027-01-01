import {
  getInteractiveCopy,
  type InteractiveCopy,
  type PowerMeters,
  type PowerOutcomeCategory,
} from "./interactive";
import { context, type Factory } from "./simulation";

const initialMeters: PowerMeters = {
  agency: 100,
  visibility: 100,
  compliance: 0,
};

function clampMeter(value: number) {
  return Math.min(100, Math.max(0, value));
}

function applyDelta(current: PowerMeters, delta: PowerMeters): PowerMeters {
  return {
    agency: clampMeter(current.agency + delta.agency),
    visibility: clampMeter(current.visibility + delta.visibility),
    compliance: clampMeter(current.compliance + delta.compliance),
  };
}

function getCategoryLabel(copy: InteractiveCopy, category: PowerOutcomeCategory) {
  if (category === "changed") return copy.changedLabel;
  if (category === "symbolic") return copy.symbolicLabel;
  return copy.shapedLabel;
}

function getDominantCategory(counts: Record<PowerOutcomeCategory, number>): PowerOutcomeCategory {
  const ordered: PowerOutcomeCategory[] = ["shaped", "symbolic", "changed"];
  return ordered.reduce((dominant, category) => (counts[category] > counts[dominant] ? category : dominant));
}

export const createPower: Factory = (lang) => {
  const c = getInteractiveCopy(lang);
  const order = c.levels.flatMap((level) => level.decisions.map((q) => ({ q, level })));
  const counts = { shaped: 0, symbolic: 0, changed: 0 };
  let turn = 0;
  let meters = initialMeters;
  return {
    title: c.gameTitle,
    type: c.typeLabel,
    total: order.length,
    intro: [[c.introStatement, c.introCopy].join(" ")],
    start: c.startLabel,
    context: context(c),
    note: c.inspiration,
    scene: () => ({}),
    meters: () => [
      { label: c.agencyLabel, value: meters.agency },
      { label: c.visibilityLabel, value: meters.visibility },
      { label: c.complianceLabel, value: meters.compliance },
      ...Object.keys(counts).map((key) => ({
        label: getCategoryLabel(c, key as PowerOutcomeCategory),
        value: counts[key],
      })),
    ],
    question() {
      const { q, level } = order[turn];
      return {
        id: q.id,
        phase: [level.label, level.title].join(" · "),
        prompt: q.prompt,
        body: [level.theme, level.scenario, q.detail, q.systemNote].filter(Boolean),
        choices: q.choices.map((a) => ({
          id: a.id,
          label: a.label,
          detail: [a.status, a.originalLabel].filter(Boolean).join(" · "),
          locked: a.disabled ? a.disabledReason || a.status || "×" : "",
          emphasis: a.reasonable,
          offset: a.offset,
        })),
      };
    },
    apply(index) {
      const choice = order[turn++].q.choices[index];
      meters = applyDelta(meters, choice.delta);
      counts[choice.category]++;
      return {
        tag: getCategoryLabel(c, choice.category),
        reaction: [choice.thought, choice.response].filter(Boolean),
      };
    },
    ending() {
      const id = getDominantCategory(counts);
      const end = c.resultVariants[id];
      return { id, title: end.title, text: [end.eyebrow, end.copy, c.resultTitle, c.resultCopy, c.resultQuote] };
    },
  };
};
