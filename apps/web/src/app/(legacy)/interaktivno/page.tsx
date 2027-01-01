import type { Metadata } from "next";
import { GameJackets } from "@/components/game-jackets";

import listingStyles from "@/components/interactive-listing.module.css";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getAlgorithmCopy } from "@/lib/algorithm-interactive-copy";
import { getDictionary, resolveLang, withLang, type Lang } from "@/lib/i18n";
import { getInteractiveCopy } from "@/lib/interactive";
import {
  getInteractiveListingCopy,
  type InteractiveSlug,
} from "@/lib/interactive-listing";
import { getNeutralManCopy } from "@/lib/neutral-man-interactive-copy";
import { getRogoznaCopy } from "@/lib/rogozna-interactive";
import { buildSeoMetadata } from "@/lib/seo";
import { getWaitingRoomCopy } from "@/lib/waiting-room-interactive";

type SearchParamValue = string | string[] | undefined;

const questions = {
  sr: {
    play: "Igraj", resume: "Nastavi partiju",
    "moc": "Ko odlučuje o čemu se glasa?",
    "neutralni-covek": "Ko će stati uz tebe kad svi zaćute?",
    "cekaonica": "Koliko puta možeš da se vratiš na isti šalter?",
    "algoritam": "Šta ostaje od priče kad svi podele samo naslov?",
    "rogozna": "Hoće li dokaz stići pre nego što nestane šuma?",
  },
  en: {
    play: "Play", resume: "Resume game",
    "moc": "Who sets the agenda?",
    "neutralni-covek": "Who will speak up for you?",
    "cekaonica": "How often can you return to the same counter?",
    "algoritam": "What if only the headline spreads?",
    "rogozna": "Will the evidence arrive before the forest is gone?",
  },
  tr: {
    play: "Oyna", resume: "Oyuna dön",
    "moc": "Gündemi kim belirler?",
    "neutralni-covek": "Herkes susarsa seni kim savunur?",
    "cekaonica": "Aynı gişeye kaç kez dönebilirsin?",
    "algoritam": "Yalnızca başlık paylaşılırsa ne olur?",
    "rogozna": "Orman yok olmadan kanıt gelecek mi?",
  },
  fr: {
    play: "Jouer", resume: "Reprendre",
    "moc": "Qui fixe l’ordre du jour ?",
    "neutralni-covek": "Qui prendra ta défense ?",
    "cekaonica": "Combien de fois reviendras-tu au même guichet ?",
    "algoritam": "Et si seul le titre circulait ?",
    "rogozna": "La preuve arrivera-t-elle avant que la forêt disparaisse ?",
  },
  de: {
    play: "Spielen", resume: "Weiterspielen",
    "moc": "Wer bestimmt, worüber abgestimmt wird?",
    "neutralni-covek": "Wer steht zu dir, wenn alle schweigen?",
    "cekaonica": "Wie oft kannst du zum selben Schalter zurück?",
    "algoritam": "Was bleibt, wenn alle nur die Überschrift teilen?",
    "rogozna": "Kommt der Beweis, bevor der Wald verschwindet?",
  },
  es: {
    play: "Jugar", resume: "Continuar partida",
    "moc": "¿Quién decide qué se vota?",
    "neutralni-covek": "¿Quién te defenderá si todos callan?",
    "cekaonica": "¿Cuántas veces volverás a la misma ventanilla?",
    "algoritam": "¿Y si todos comparten solo el titular?",
    "rogozna": "¿Llegará la prueba antes de que desaparezca el bosque?",
  },
  el: {
    play: "Παίξε", resume: "Συνέχεια",
    "moc": "Ποιος ορίζει την ατζέντα;",
    "neutralni-covek": "Ποιος θα σε υπερασπιστεί;",
    "cekaonica": "Πόσες φορές θα γυρίσεις στο ίδιο γκισέ;",
    "algoritam": "Κι αν όλοι μοιραστούν μόνο τον τίτλο;",
    "rogozna": "Θα έρθουν οι αποδείξεις πριν χαθεί το δάσος;",
  },
  ar: {
    play: "العب", resume: "تابع اللعب",
    "moc": "من يقرر ما يُطرح للتصويت؟",
    "neutralni-covek": "من سيقف بجانبك حين يصمت الجميع؟",
    "cekaonica": "كم مرة ستعود إلى الشباك نفسه؟",
    "algoritam": "ماذا يبقى حين يتداول الناس العنوان وحده؟",
    "rogozna": "هل سيصل الدليل قبل اختفاء الغابة؟",
  },
} satisfies Record<Lang, Record<InteractiveSlug | "play" | "resume", string>>;

export function generateMetadata({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}): Metadata {
  const lang = resolveLang(searchParams.lang);
  const copy = getInteractiveCopy(lang);

  return buildSeoMetadata({
    lang,
    pathname: "/interaktivno",
    title: `${copy.sectionLabel} | Avangarda`,
    description: copy.listingSeoDescription,
  });
}

export default function InteractiveListingPage({
  searchParams,
}: {
  searchParams: Record<string, SearchParamValue>;
}) {
  const lang = resolveLang(searchParams.lang);
  const t = getDictionary(lang);
  const copy = getInteractiveCopy(lang);
  const algorithmCopy = getAlgorithmCopy(lang);
  const neutralCopy = getNeutralManCopy(lang);
  const rogoznaCopy = getRogoznaCopy(lang);
  const waitingCopy = getWaitingRoomCopy(lang);

  const labels = questions[lang];
  const games = [
    ["moc", copy], ["neutralni-covek", neutralCopy], ["cekaonica", waitingCopy],
    ["algoritam", algorithmCopy], ["rogozna", rogoznaCopy],
  ] as const;

  return (
    <>
      <SiteHeader lang={lang} currentPath="/interaktivno" activeNav="news" />
      <main className={`site-main ${listingStyles.page}`}>
        <div className={listingStyles.inner}>
          <div className={listingStyles.mast}>
            <h1>{copy.sectionLabel}<span aria-hidden="true">.</span></h1>
            <span dir="ltr" aria-hidden="true">01 / {String(games.length).padStart(2, "0")}</span>
          </div>
          <GameJackets play={labels.play} resume={labels.resume} games={games.map(([slug, game]) => {
            const { number, formatLabel } = getInteractiveListingCopy(lang, slug);
            return {
              slug, number, formatLabel, href: withLang(`/interaktivno/${slug}`, lang),
              title: game.gameTitle, duration: game.durationValue, question: labels[slug],
            };
          })} />
        </div>
      </main>
      <SiteFooter lang={lang} t={t} />
    </>
  );
}
