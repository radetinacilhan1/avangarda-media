import type { Lang } from "@/lib/i18n";

const labels = {
  sr: ["Kako je korišćen AI","Uređivanje teksta","Lektura","Prevod","Transkripcija","Sažimanje izvora","Obrada podataka","Opis ili alt tekst fotografije","Obrada fotografije","Generisanje ilustracije","Audio ili video","Drugo"],
  en: ["How AI was used","Text editing","Proofreading","Translation","Transcription","Source summaries","Data processing","Photo description or alt text","Photo editing","Illustration generation","Audio or video","Other"],
  tr: ["Yapay zekâ nasıl kullanıldı","Metin düzenleme","Düzeltme","Çeviri","Deşifre","Kaynakları özetleme","Veri işleme","Fotoğraf açıklaması veya alternatif metin","Fotoğraf düzenleme","İllüstrasyon oluşturma","Ses veya video","Diğer"],
  fr: ["Utilisation de l’IA","Édition du texte","Relecture","Traduction","Transcription","Résumé des sources","Traitement des données","Description ou texte alternatif de la photo","Retouche photo","Création d’illustrations","Audio ou vidéo","Autre"],
  de: ["Wie KI eingesetzt wurde","Textbearbeitung","Korrekturlesen","Übersetzung","Transkription","Zusammenfassung von Quellen","Datenverarbeitung","Bildbeschreibung oder Alternativtext","Bildbearbeitung","Erstellung von Illustrationen","Audio oder Video","Sonstiges"],
  es: ["Cómo se utilizó la IA","Edición del texto","Corrección","Traducción","Transcripción","Resumen de fuentes","Procesamiento de datos","Descripción de la foto o texto alternativo","Edición de fotos","Generación de ilustraciones","Audio o vídeo","Otro"],
  el: ["Πώς χρησιμοποιήθηκε η ΤΝ","Επεξεργασία κειμένου","Διόρθωση","Μετάφραση","Μεταγραφή","Περίληψη πηγών","Επεξεργασία δεδομένων","Περιγραφή ή εναλλακτικό κείμενο φωτογραφίας","Επεξεργασία φωτογραφίας","Δημιουργία εικονογράφησης","Ήχος ή βίντεο","Άλλο"],
  ar: ["كيف استُخدم الذكاء الاصطناعي","تحرير النص","التدقيق اللغوي","الترجمة","التفريغ النصي","تلخيص المصادر","معالجة البيانات","وصف الصورة أو النص البديل","تحرير الصور","إنشاء رسم توضيحي","الصوت أو الفيديو","أخرى"],
};
const purposes = ["editing","proofreading","translation","transcription","summary","analysis","alt","photo","illustration","audioVideo","other"];
type Disclosure = { status?: string; purposes?: unknown[]; notes?: Partial<Record<Lang,string>> };

export function aiDisclosure(value: unknown, lang: Lang) {
  const data = value as Disclosure | null;
  if (data?.status !== "yes" || !Array.isArray(data.purposes)) return null;
  const options = purposes.filter(key => data.purposes?.includes(key));
  const noteLang = [lang, "sr" as const, ...Object.keys(labels) as Lang[]].find(code =>
    typeof data.notes?.[code] === "string" && data.notes[code]?.trim());
  if (!options.length || (!noteLang && options.includes("other"))) return null;
  const copy = labels[lang];
  return {
    title: copy[0],
    purposes: options.map(id => copy[1 + purposes.indexOf(id)]).join(" · "),
    note: noteLang && data.notes?.[noteLang],
    noteLang,
  };
}
