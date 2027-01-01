import type { InteractiveCopy, PowerChoice, PowerDecision, PowerLevel } from "@/lib/interactive";
import type { Lang } from "@/lib/i18n";
import { ar } from "@/lib/power-locales/ar";
import { de } from "@/lib/power-locales/de";
import { el } from "@/lib/power-locales/el";
import { es } from "@/lib/power-locales/es";
import { fr } from "@/lib/power-locales/fr";
import { tr } from "@/lib/power-locales/tr";

type ChoiceText = Pick<PowerChoice, "label" | "response" | "thought" | "status" | "disabledReason" | "originalLabel">;
type DecisionText = Pick<PowerDecision, "prompt" | "detail" | "systemNote"> & {
  choices: Record<string, ChoiceText>;
};
type LevelText = Pick<PowerLevel, "label" | "theme" | "scenario">;

export type PowerTranslation = Pick<InteractiveCopy,
  | "listingIntro" | "gameSubtitle" | "introEyebrow" | "introStatement" | "introCopy"
  | "resultTitle" | "resultCopy" | "resultQuote" | "resultVariants" | "contextIntro"
  | "inspiration" | "seoDescription" | "listingSeoDescription"
> & {
  context: [string, string, string];
  levels: Record<PowerLevel["id"], LevelText>;
  decisions: Record<string, DecisionText>;
};

export const powerTranslations: Record<Exclude<Lang, "sr" | "en">, PowerTranslation> = {
  ar, de, el, es, fr, tr,
};

// Choice IDs can recur across decisions. Translate by both IDs, never by position.
export function translatePower(levels: PowerLevel[], text: PowerTranslation, titles: InteractiveCopy["levelTitles"]) {
  const { levels: captions, decisions, context, ...narrative } = text;
  return {
    ...narrative,
    contextCards: context.map((copy, index) => ({ title: titles[index], copy })),
    levels: levels.map(level => ({
      ...level,
      ...captions[level.id],
      title: titles[level.id - 1],
      decisions: level.decisions.map(decision => {
        const { choices, ...description } = decisions[decision.id];
        return {
          ...decision,
          ...description,
          choices: decision.choices.map(choice => ({ ...choice, ...choices[choice.id] })),
        };
      }),
    })),
  };
}
