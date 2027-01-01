import { context, type Factory } from "./simulation";
import {
  ROGOZNA_DAMAGE_RATE,
  getRogoznaDamageBand,
  getRogoznaEnding,
  type RogoznaChoice,
  type RogoznaCondition,
  getRogoznaCopy,
  type RogoznaEvidenceType,
  type RogoznaLocation,
  type RogoznaMeters,
  type RogoznaOutcomeSummary,
  type RogoznaPublicationMode,
} from "@/lib/rogozna-interactive";

type ChoiceLogEntry = {
  decisionId: string;
  choiceId: string;
  location: RogoznaLocation;
  request: boolean;
  officialResponse?: "procedural" | "concrete";
  delay: boolean;
  publication?: RogoznaPublicationMode;
  credibilityRisk: number;
  evidenceAtChoice: number;
  diversityAtChoice: number;
};

const initialMeters: RogoznaMeters = {
  evidence: 0,
  time: 0,
  damage: 5,
  trust: 50,
};

const evidenceOrder: RogoznaEvidenceType[] = [
  "photo",
  "testimony",
  "document",
  "sample",
  "officialResponse",
  "fieldNote",
];

const locationOrder: RogoznaLocation[] = ["forest", "creek", "village", "road", "institution", "archive"];

function clamp(value: number) {
  return Math.min(100, Math.max(0, value));
}

function applyDelta(current: RogoznaMeters, delta: RogoznaMeters): RogoznaMeters {
  return {
    evidence: clamp(current.evidence + delta.evidence),
    time: Math.max(0, current.time + delta.time),
    damage: clamp(Math.round(current.damage + delta.damage * ROGOZNA_DAMAGE_RATE)),
    trust: clamp(current.trust + delta.trust),
  };
}

function conditionMatches(
  condition: RogoznaCondition | undefined,
  meters: RogoznaMeters,
  evidenceTypes: RogoznaEvidenceType[],
  log: ChoiceLogEntry[]
) {
  if (!condition) return true;
  if (condition.minTrust !== undefined && meters.trust < condition.minTrust) return false;
  if (condition.maxTrust !== undefined && meters.trust > condition.maxTrust) return false;
  if (condition.minEvidenceTypes !== undefined && evidenceTypes.length < condition.minEvidenceTypes) {
    return false;
  }
  if (condition.evidenceAny?.length && !condition.evidenceAny.some((type) => evidenceTypes.includes(type))) {
    return false;
  }
  if (condition.evidenceAll?.length && !condition.evidenceAll.every((type) => evidenceTypes.includes(type))) {
    return false;
  }
  if (condition.choiceMade && !log.some((entry) => entry.choiceId === condition.choiceMade)) return false;
  return true;
}

function resolveChoices(
  choices: RogoznaChoice[],
  meters: RogoznaMeters,
  evidenceTypes: RogoznaEvidenceType[],
  log: ChoiceLogEntry[]
) {
  const resolvedGroups = new Set<string>();

  return choices.filter((choice) => {
    if (!choice.variantGroup) {
      return conditionMatches(choice.condition, meters, evidenceTypes, log);
    }
    if (resolvedGroups.has(choice.variantGroup)) return false;
    if (!conditionMatches(choice.condition, meters, evidenceTypes, log)) return false;
    resolvedGroups.add(choice.variantGroup);
    return true;
  });
}

export const createRogozna: Factory = (lang) => {
  const c = getRogoznaCopy(lang);
  const turns = c.phases.flatMap((phase) => phase.decisions.map((q) => ({ q, phase })));
  let meters = initialMeters;
  let types: RogoznaEvidenceType[] = [];
  const log: ChoiceLogEntry[] = [];
  const choices = () => resolveChoices(turns[log.length].q.choices, meters, types, log);
  const summary = (): RogoznaOutcomeSummary => ({
    meters,
    evidenceTypes: types,
    requestCount: log.filter((item) => item.request).length,
    responseCount: log.filter((item) => item.officialResponse).length,
    concreteResponseCount: log.filter((item) => item.officialResponse === "concrete").length,
    delayCount: log.filter((item) => item.delay).length,
    credibilityRisk: log.reduce((sum, item) => sum + item.credibilityRisk, 0),
    publications: log.flatMap((item) =>
      item.publication
        ? [
            {
              mode: item.publication,
              evidenceAtChoice: item.evidenceAtChoice,
              diversityAtChoice: item.diversityAtChoice,
            },
          ]
        : []
    ),
  });
  const evidence = () => evidenceOrder.filter((id) => types.includes(id)).map((id) => c.evidenceLabels[id]);
  return {
    title: c.gameTitle,
    type: c.typeLabel,
    total: turns.length,
    intro: [c.gameSubtitle, c.introStatement, c.introCopy],
    start: c.startLabel,
    context: context(c),
    note: c.inspiration,
    scene: () => {
      const available = log.length < turns.length ? choices() : [];
      return {
        sites: locationOrder.map((id) => c.locationLabels[id]),
        visits: log.map((a) => locationOrder.indexOf(a.location)),
        stamp: c.dossierLabel + " · " + types.length + "/6",
        reports: [
          { title: c.dossierLabel, body: evidence().join(" · ") || c.emptyDossierLabel },
          {
            title: c.visitedLabel,
            body: locationOrder
              .map(
                (id, i) =>
                  i +
                  1 +
                  " " +
                  c.locationLabels[id] +
                  " · " +
                  (available.some((a) => a.location === id)
                    ? c.availableStatusLabel
                    : log.some((a) => a.location === id)
                    ? c.visitedStatusLabel
                    : c.lockedStatusLabel)
              )
              .join("\n"),
          },
        ],
      };
    },
    meters: () => {
      const s = summary();
      return [
        { label: c.evidenceLabel, value: meters.evidence },
        { label: c.timeLabel, value: meters.time, unit: c.daysLabel },
        { label: c.damageLabel, value: meters.damage, unit: "%" },
        { label: c.trustLabel, value: meters.trust },
        { label: c.dossierLabel, value: types.length },
        { label: c.requestsLabel, value: s.requestCount },
        { label: c.responsesLabel, value: s.responseCount },
        { label: c.concreteResponsesLabel, value: s.concreteResponseCount },
        { label: c.delaysLabel, value: s.delayCount },
      ];
    },
    question() {
      const { phase, q } = turns[log.length];
      return {
        id: q.id,
        phase: phase.label + " · " + phase.title,
        prompt: q.prompt,
        body: [phase.theme, phase.scenario, q.detail],
        choices: choices().map((a) => ({
          id: a.id,
          label: a.action,
          location: locationOrder.indexOf(a.location),
          detail: c.locationLabels[a.location],
        })),
      };
    },
    apply(i) {
      const a = choices()[i];
      meters = applyDelta(meters, a.delta);
      types = Array.from(new Set([...types, ...(a.evidence ?? [])]));
      log.push({
        decisionId: turns[log.length].q.id,
        choiceId: a.id,
        location: a.location,
        request: Boolean(a.request),
        officialResponse: a.officialResponse,
        delay: Boolean(a.delay),
        publication: a.publication,
        credibilityRisk: a.credibilityRisk ?? 0,
        evidenceAtChoice: meters.evidence,
        diversityAtChoice: types.length,
      });
      return {
        tag: [
          c.locationLabels[a.location],
          a.request && c.requestsLabel,
          a.officialResponse === "concrete" ? c.concreteResponsesLabel : a.officialResponse && c.responsesLabel,
          a.delay && c.delaysLabel,
        ]
          .filter(Boolean)
          .join(" · "),
        reaction: [
          a.response,
          ...(a.evidence ?? []).map((k) => c.evidenceLabels[k]),
          c.damageMessages[getRogoznaDamageBand(meters.damage)],
        ],
      };
    },
    ending() {
      const id = getRogoznaEnding(summary()),
        end = c.endings[id];
      return { id, title: end.title, text: [end.eyebrow, end.copy, end.quote] };
    },
  };
};
