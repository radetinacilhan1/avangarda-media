import { context, type Factory } from "./simulation";
import { getNeutralManCopy } from "./neutral-man-interactive-copy";
import {
  applyNeutralManChoice,
  createInitialNeutralManState,
  currentNeutralManDecision,
  neutralManMirrorKind,
  startNeutralManGame,
} from "./neutral-man-interactive";

export const createNeutral: Factory = (lang) => {
  const c = getNeutralManCopy(lang);
  let state = startNeutralManGame(createInitialNeutralManState());
  const kinds = Object.keys(c.choiceKinds);
  return {
    title: c.gameTitle,
    type: c.typeLabel,
    total: c.situations.length,
    intro: [c.gameSubtitle, c.introTitle, c.introCopy],
    start: c.startLabel,
    context: context(c),
    note: c.disclaimer,
    meters: () => [
      { label: c.metricPeace, value: state.metrics.peace },
      { label: c.metricReputation, value: state.metrics.reputation },
      { label: c.metricSolidarity, value: state.metrics.solidarity },
      { label: c.metricBoundary, value: state.metrics.boundary },
      { label: c.communityLabel, value: state.counters.communityPresence },
      ...kinds.map((kind) => ({
        label: c.choiceKinds[kind],
        value: state.log.filter((a) => a.choiceKind === kind).length,
      })),
    ],
    scene: () => ({
      community: state.counters.communityPresence,
      stamp: c.communityLabel + " · " + state.counters.communityPresence + " / 8",
    }),
    question() {
      const index = state.decisionIndex,
        q = c.situations[index],
        decision = currentNeutralManDecision(state);
      const body = [q.body];
      if (index === c.situations.length - 1)
        body.push(c.mirrorLabel + " · " + c.mirrors[neutralManMirrorKind(state)]);
      return {
        id: decision.id,
        phase: c.situationLabel + " " + (index + 1),
        prompt: q.title,
        body,
        choices: decision.choices.map(({ id }, i) => ({ id, ...q.choices[i] })),
      };
    },
    apply(i) {
      const a = currentNeutralManDecision(state).choices[i];
      const q = c.situations[state.decisionIndex];
      const delayed = state.counters.delayedResponses;
      state = applyNeutralManChoice(state, a.id);
      const reaction = [q.choices[i].detail, c.mirrors[a.kind]];
      if (delayed && state.decisionIndex === c.situations.length) {
        reaction.push(c.mirrorLabel + " · " + c.mirrors.neutral);
      }
      return { tag: c.choiceKinds[a.kind], reaction };
    },
    ending() {
      const id = state.endingId,
        end = c.endings[id];
      return { id, title: end.title, text: [c.resultEyebrow, end.body, c.mirrors[neutralManMirrorKind(state)]] };
    },
  };
};
