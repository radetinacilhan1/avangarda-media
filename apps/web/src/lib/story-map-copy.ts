import type { Lang } from "@/lib/i18n";

const labels: Record<Lang, string[]> = {
  sr: ["Pronađi mesto ili priču", "Mesta", "Ceo ekran", "Izađi iz celog ekrana", "Svet", "Po broju priča", "Abecedno", "Očisti sve", "Nema rezultata", "Nazad", "Prethodno", "Sledeće", "Proširi", "Smanji", "Otvori ceo članak", "Otvori celu galeriju", "Otvori dokumentarac", "Povezana mesta", "Lik na mapi", "Izbor važi samo u ovom pregledaču. Lik označava mesto priče.", "Reporter", "Fotograf", "S mikrofonom", "S rancem", "Bez lika", "Svi autori", "Prikaži na mapi"],
  en: ["Find a place or story", "Places", "Full screen", "Exit full screen", "World", "By story count", "Alphabetically", "Clear all", "No results", "Back", "Previous", "Next", "Expand", "Collapse", "Open full article", "Open full gallery", "Open documentary", "Related places", "Map character", "Saved in this browser only. Characters mark story locations.", "Reporter", "Photographer", "Microphone", "Backpack", "None", "All authors", "Show on map"],
  tr: ["Yer veya hikâye ara", "Yerler", "Tam ekran", "Tam ekrandan çık", "Dünya", "Hikâye sayısına göre", "Alfabetik", "Tümünü temizle", "Sonuç yok", "Geri", "Önceki", "Sonraki", "Genişlet", "Daralt", "Yazının tamamını aç", "Tüm galeriyi aç", "Belgeseli aç", "İlgili yerler", "Harita karakteri", "Yalnızca bu tarayıcıya kaydedilir. Karakter hikâyenin geçtiği yeri gösterir.", "Muhabir", "Fotoğrafçı", "Mikrofonlu", "Sırt çantalı", "Yok", "Tüm yazarlar", "Haritada göster"],
  fr: ["Chercher un lieu ou un récit", "Lieux", "Plein écran", "Quitter le plein écran", "Monde", "Nombre de récits", "Ordre alphabétique", "Tout effacer", "Aucun résultat", "Retour", "Précédent", "Suivant", "Agrandir", "Réduire", "Lire tout l’article", "Ouvrir la galerie", "Ouvrir le documentaire", "Lieux associés", "Personnage sur la carte", "Enregistré dans ce navigateur uniquement. Le personnage indique le lieu du récit.", "Reporter", "Photographe", "Micro", "Sac à dos", "Aucun", "Tous les auteurs", "Voir sur la carte"],
  de: ["Ort oder Beitrag suchen", "Orte", "Vollbild", "Vollbild beenden", "Welt", "Nach Beitragszahl", "Alphabetisch", "Alle löschen", "Keine Ergebnisse", "Zurück", "Zurückblättern", "Weiter", "Erweitern", "Verkleinern", "Ganzen Artikel öffnen", "Ganze Galerie öffnen", "Dokumentarfilm öffnen", "Verbundene Orte", "Kartenfigur", "Nur in diesem Browser gespeichert. Die Figur markiert den Ort der Geschichte.", "Reporter", "Fotograf", "Mit Mikrofon", "Mit Rucksack", "Keine", "Alle Autoren", "Auf Karte zeigen"],
  es: ["Buscar un lugar o una historia", "Lugares", "Pantalla completa", "Salir de pantalla completa", "Mundo", "Por número de historias", "Alfabético", "Borrar todo", "Sin resultados", "Volver", "Anterior", "Siguiente", "Ampliar", "Reducir", "Abrir artículo completo", "Abrir galería completa", "Abrir documental", "Lugares relacionados", "Personaje del mapa", "Solo se guarda en este navegador. El personaje indica el lugar de la historia.", "Reportero", "Fotógrafo", "Con micrófono", "Con mochila", "Ninguno", "Todos los autores", "Mostrar en el mapa"],
  el: ["Βρες μέρος ή ιστορία", "Μέρη", "Πλήρης οθόνη", "Έξοδος από πλήρη οθόνη", "Κόσμος", "Ανά αριθμό ιστοριών", "Αλφαβητικά", "Εκκαθάριση", "Κανένα αποτέλεσμα", "Πίσω", "Προηγούμενο", "Επόμενο", "Επέκταση", "Σύμπτυξη", "Άνοιγμα άρθρου", "Άνοιγμα συλλογής", "Άνοιγμα ντοκιμαντέρ", "Σχετικά μέρη", "Φιγούρα στον χάρτη", "Αποθηκεύεται μόνο σε αυτό το πρόγραμμα περιήγησης. Η φιγούρα δείχνει την τοποθεσία της ιστορίας.", "Ρεπόρτερ", "Φωτογράφος", "Με μικρόφωνο", "Με σακίδιο", "Χωρίς φιγούρα", "Όλοι οι συντάκτες", "Προβολή στον χάρτη"],
  ar: ["ابحث عن مكان أو قصة", "الأماكن", "ملء الشاشة", "الخروج من ملء الشاشة", "العالم", "حسب عدد القصص", "أبجديًا", "مسح الكل", "لا توجد نتائج", "رجوع", "السابق", "التالي", "توسيع", "تصغير", "افتح المقال كاملًا", "افتح المعرض كاملًا", "افتح الفيلم الوثائقي", "أماكن ذات صلة", "شخصية الخريطة", "يُحفظ الخيار في هذا المتصفح فقط. تشير الشخصية إلى مكان القصة.", "مراسل", "مصور", "مع ميكروفون", "مع حقيبة ظهر", "بدون شخصية", "جميع الكتّاب", "عرض على الخريطة"]
};

const panelText: Record<Lang, [string, string, string, string, string]> = {
  sr: ["Priče iz mesta", "Pregled priče", "Sva mesta", "Izaberi mesto", "Arhiva ovog mesta"],
  en: ["Stories from this place", "Story preview", "All places", "Choose a place", "Place archive"],
  tr: ["Bu yerden hikâyeler", "Hikâye önizlemesi", "Tüm yerler", "Yer seç", "Yer arşivi"],
  fr: ["Récits de ce lieu", "Aperçu du récit", "Tous les lieux", "Choisir un lieu", "Archives de ce lieu"],
  de: ["Beiträge aus diesem Ort", "Vorschau", "Alle Orte", "Ort auswählen", "Ortsarchiv"],
  es: ["Historias de este lugar", "Vista previa", "Todos los lugares", "Elige un lugar", "Archivo del lugar"],
  el: ["Ιστορίες του τόπου", "Προεπισκόπηση ιστορίας", "Όλα τα μέρη", "Επίλεξε μέρος", "Αρχείο του τόπου"],
  ar: ["قصص من المكان", "معاينة القصة", "جميع الأماكن", "اختر مكانًا", "أرشيف المكان"],
};

export function mapLabels(lang: Lang) {
  const [placeStories, preview, allPlaces, choosePlace, archive] = panelText[lang];
  const [search, places, full, exit, world, count, alpha, clear, empty, back, previous, next, expand, shrink,
    article, gallery, documentary, related, character, local, reporter, photographer, microphone, backpack, none, allAuthors, show] = labels[lang];
  return {placeStories, preview, allPlaces, choosePlace, archive,
    search, places, full, exit, world, count, alpha, clear, empty, back, previous, next, expand, shrink,
    article, gallery, documentary, related, character, local, reporter, photographer, microphone, backpack, none, allAuthors, show};
}
