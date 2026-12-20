import type { Lang } from "@/lib/i18n";

export const topicCopy = {
  sr: ["Sve teme", "Zatvori spisak", "Pronađi temu", "Nema tema za ovu pretragu."],
  en: ["All topics", "Close list", "Find a topic", "No matching topics."],
  tr: ["Tüm konular", "Listeyi kapat", "Konu ara", "Eşleşen konu yok."],
  fr: ["Tous les thèmes", "Fermer la liste", "Chercher un thème", "Aucun thème trouvé."],
  de: ["Alle Themen", "Liste schließen", "Thema suchen", "Keine passenden Themen."],
  es: ["Todos los temas", "Cerrar lista", "Buscar un tema", "No se encontraron temas."],
  el: ["Όλα τα θέματα", "Κλείσιμο λίστας", "Αναζήτηση θέματος", "Δεν βρέθηκαν θέματα."],
  ar: ["كل المواضيع", "إغلاق القائمة", "ابحث عن موضوع", "لم يتم العثور على مواضيع."]
} satisfies Record<Lang, string[]>;

export type TopicItem = { slug: string; name: string; href: string };

// Some legacy URLs use the original numbered slug. Never infer a topic from
// the label being displayed, the row position, or a translated sort order.
const covers = [
  { art: "ekologija", slugs: ["topic-1", "ekologija"] },
  { art: "geopolitika", slugs: ["geopolitika"] },
  { art: "identitet", slugs: ["topic-5", "identitet"] },
  { art: "istorija", slugs: ["istorija"] },
];

export function topicCovers(items: TopicItem[]) {
  return covers.flatMap(({ art, slugs }) => {
    const topic = items.find(item => slugs.includes(item.slug));
    return topic ? [{ ...topic, art }] : [];
  });
}

export function topicKey(value: string, lang: Lang) {
  return value.toLocaleLowerCase(lang).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "dj")
    .replace(/ı/g, "i").replace(/ς/g, "σ").trim();
}
