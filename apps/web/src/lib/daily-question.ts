import type { Lang } from "@/lib/i18n";

export type VoteAnswer = "A" | "B";
export type VoteCounts = { votesA: number; votesB: number };

// The CMS supplies two free-text answers, often a short label and a comma.
// Keep arbitrary editorial wording intact when there is no distinct label.
export function splitPollAnswer(answer: string) {
  const parts = /^([^\s,،:]{1,10})(?:\s*[,،:]|\s+[–—-])\s+(.+)$/u.exec(answer);
  if (parts) return { label: parts[1], detail: parts[2] };
  return /^\S{1,10}$/u.test(answer) ? { label: answer, detail: "" } : { label: "", detail: answer };
}

export function confirmedCounts(data: unknown, question: { id?: number; voteRound?: number }): VoteCounts | null {
  if (!data || typeof data !== "object") return null;
  const { id, voteRound, votesA, votesB } = data as Partial<VoteCounts & typeof question>;
  if (question.id != null && id !== question.id) return null;
  if (voteRound !== (question.voteRound ?? 1)) return null;
  if (![votesA, votesB].every(value => Number.isSafeInteger(value) && value >= 0)) return null;
  if (!Number.isSafeInteger(votesA + votesB)) return null;
  return { votesA, votesB };
}

export function pollTotals({ votesA, votesB }: VoteCounts) {
  const total = votesA + votesB;
  const percentA = total ? Math.round(100 * votesA / total) : 0;
  return { total, percentA, percentB: total ? 100 - percentA : 0 };
}

// Three pixels of ink per visible mark, plus the actual CSS gap between strokes.
export function pollMarks({ votesA, votesB }: VoteCounts, width: number, gap: number) {
  const total = votesA + votesB;
  const capacity = Math.floor((width + gap) / (3 + gap));
  const count = Math.min(total, capacity);
  const first = count === total ? votesA : Math.round(count * votesA / total);
  return { count, first };
}

export function voteCountLabel(lang: Lang, count: number) {
  const last = count % 10;
  const teen = count % 100;
  const labels: Record<Lang, string> = {
    sr: last === 1 && teen !== 11 ? "glas" : last >= 2 && last <= 4 && (teen < 12 || teen > 14) ? "glasa" : "glasova",
    en: count === 1 ? "vote" : "votes",
    tr: "oy",
    fr: count < 2 ? "vote" : "votes",
    de: count === 1 ? "Stimme" : "Stimmen",
    es: count === 1 ? "voto" : "votos",
    el: count === 1 ? "ψήφος" : "ψήφοι",
    ar: count === 2 ? "صوتان" : teen >= 3 && teen <= 10 ? "أصوات" : "صوت"
  };
  return `${count} ${labels[lang]}`;
}

export const pollCopy: Record<Lang, { show: string; back: string; empty: string; selected: string; error: string }> = {
  sr: {
    show: "Pogledaj rezultate", back: "Nazad na pitanje", empty: "Još nema glasova.", selected: "Vaš izbor",
    error: "Glas nije potvrđen. Izaberite odgovor ponovo."
  },
  en: {
    show: "View results", back: "Back to question", empty: "No votes yet.", selected: "Your choice",
    error: "Your vote could not be confirmed. Please select an answer again."
  },
  tr: {
    show: "Sonuçları gör", back: "Soruya dön", empty: "Henüz oy yok.", selected: "Seçiminiz",
    error: "Oyunuz onaylanamadı. Lütfen yeniden bir seçenek belirleyin."
  },
  fr: {
    show: "Voir les résultats", back: "Retour à la question", empty: "Aucun vote pour le moment.", selected: "Votre choix",
    error: "Votre vote n’a pas été confirmé. Veuillez choisir à nouveau une réponse."
  },
  de: {
    show: "Ergebnisse ansehen", back: "Zurück zur Frage", empty: "Noch keine Stimmen.", selected: "Ihre Wahl",
    error: "Ihre Stimme konnte nicht bestätigt werden. Bitte wählen Sie erneut eine Antwort."
  },
  es: {
    show: "Ver resultados", back: "Volver a la pregunta", empty: "Aún no hay votos.", selected: "Tu elección",
    error: "No se pudo confirmar tu voto. Vuelve a elegir una respuesta."
  },
  el: {
    show: "Δείτε τα αποτελέσματα", back: "Πίσω στην ερώτηση", empty: "Δεν υπάρχουν ακόμη ψήφοι.", selected: "Η επιλογή σας",
    error: "Η ψήφος σας δεν επιβεβαιώθηκε. Επιλέξτε ξανά μια απάντηση."
  },
  ar: {
    show: "عرض النتائج", back: "العودة إلى السؤال", empty: "لا توجد أصوات بعد.", selected: "اختيارك",
    error: "تعذر تأكيد تصويتك. يرجى اختيار إجابة مرة أخرى."
  }
};
