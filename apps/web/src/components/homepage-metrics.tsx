import type { CSSProperties } from "react";
import { ImpactCounter } from "@/components/impact-counter";
import type { HomepageImpactMetrics } from "@/lib/editorial";
import type { Lang } from "@/lib/i18n";
import styles from "./homepage-numbers.module.css";

const captions = {
  sr: {
    group: "Avangarda u brojkama", missing: "Podatak nije dostupan",
    one: ["objavljena priča", "aktivna tema", "autor u mreži", "objava u poslednjih 7 dana"],
    few: ["objavljene priče", "aktivne teme", "autora u mreži", "objave u poslednjih 7 dana"],
    other: ["objavljenih priča", "aktivnih tema", "autora u mreži", "objava u poslednjih 7 dana"]
  },
  en: {
    group: "Avangarda in numbers", missing: "Data unavailable",
    one: ["published story", "active topic", "author in the network", "post in the last 7 days"],
    other: ["published stories", "active topics", "authors in the network", "posts in the last 7 days"]
  },
  tr: {
    group: "Rakamlarla Avangarda", missing: "Veri yok",
    other: ["yayımlanan hikâye", "aktif konu", "ağdaki yazar", "son 7 gündeki yayın"]
  },
  fr: {
    group: "Avangarda en chiffres", missing: "Données indisponibles",
    one: ["article publié", "thème actif", "auteur du réseau", "publication ces 7 derniers jours"],
    other: ["articles publiés", "thèmes actifs", "auteurs du réseau", "publications ces 7 derniers jours"]
  },
  de: {
    group: "Avangarda in Zahlen", missing: "Keine Daten",
    one: ["veröffentlichter Beitrag", "aktives Thema", "Autor im Netzwerk", "Beitrag in den letzten 7 Tagen"],
    other: ["veröffentlichte Beiträge", "aktive Themen", "Autoren im Netzwerk", "Beiträge in den letzten 7 Tagen"]
  },
  es: {
    group: "Avangarda en cifras", missing: "Datos no disponibles",
    one: ["historia publicada", "tema activo", "autor en la red", "publicación en los últimos 7 días"],
    other: ["historias publicadas", "temas activos", "autores en la red", "publicaciones en los últimos 7 días"]
  },
  el: {
    group: "Η Avangarda σε αριθμούς", missing: "Μη διαθέσιμα δεδομένα",
    one: ["δημοσιευμένη ιστορία", "ενεργό θέμα", "συγγραφέας στο δίκτυο", "δημοσίευση τις τελευταίες 7 ημέρες"],
    other: ["δημοσιευμένες ιστορίες", "ενεργά θέματα", "συγγραφείς στο δίκτυο", "δημοσιεύσεις τις τελευταίες 7 ημέρες"]
  },
  ar: {
    group: "أفانغاردا بالأرقام", missing: "البيانات غير متاحة",
    one: ["قصة منشورة", "موضوع نشط", "كاتب في الشبكة", "منشور خلال آخر ٧ أيام"],
    two: ["قصتان منشورتان", "موضوعان نشطان", "كاتبان في الشبكة", "منشوران خلال آخر ٧ أيام"],
    many: ["قصة منشورة", "موضوعًا نشطًا", "كاتبًا في الشبكة", "منشورًا خلال آخر ٧ أيام"],
    other: ["قصص منشورة", "موضوعات نشطة", "كتّاب في الشبكة", "منشورات خلال آخر ٧ أيام"]
  }
} satisfies Record<Lang, { group: string; missing: string; other: string[] } & Partial<Record<Intl.LDMLPluralRule, string[]>>>;

const metricsOrder = [
  ["stories", "articlesCount"], ["topics", "topicsCount"],
  ["authors", "authorsCount"], ["recent-stories", "recentArticlesCount"]
] as const;

export function HomepageMetrics({ lang, locale, metrics }: { lang: Lang; locale: string; metrics: HomepageImpactMetrics }) {
  if (metricsOrder.every(([, key]) => metrics[key] == null)) return null;
  const copy = captions[lang];
  const plurals = new Intl.PluralRules(locale);
  const numbers = new Intl.NumberFormat(locale);
  return (
    <section className={styles.frame} aria-label={copy.group} data-home-metrics="">
      <div className={styles.counters}>
        {metricsOrder.map(([id, key], index) => {
          const value = metrics[key];
          const category = value == null ? "other" : plurals.select(value);
          const labels = copy[category] ?? copy.other;
          return (
            <div key={id} className={styles.cell} style={{ "--digits": numbers.format(value ?? 0).length } as CSSProperties}>
              <ImpactCounter id={id} value={value} locale={locale} unavailable={copy.missing} />
              <b>{labels[index]}</b>
            </div>
          );
        })}
      </div>
    </section>
  );
}
