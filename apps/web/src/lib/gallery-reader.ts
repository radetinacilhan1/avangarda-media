import type { GalleryImageItem } from "./galleries";
import type { Lang } from "./i18n";

const labels: Record<Lang, [string,string,string,string,string,string,string,string,string,string,string]> = {
  sr: ["Fotoreportaže","Otvori album","Svi albumi","O seriji","Uvećaj","Prethodni album","Sledeći album","Prethodna fotografija","Sledeća fotografija","Fotografije iz albuma","Na vrh"],
  en: ["Photo stories","Open album","All albums","About the series","Enlarge","Previous album","Next album","Previous photo","Next photo","Album photos","Back to top"],
  tr: ["Foto röportajlar","Albümü aç","Tüm albümler","Seri hakkında","Büyüt","Önceki albüm","Sonraki albüm","Önceki fotoğraf","Sonraki fotoğraf","Albümdeki fotoğraflar","Başa dön"],
  fr: ["Reportages photo","Ouvrir l’album","Tous les albums","À propos de la série","Agrandir","Album précédent","Album suivant","Photo précédente","Photo suivante","Photos de l’album","Haut de page"],
  de: ["Fotoreportagen","Album öffnen","Alle Alben","Über die Serie","Vergrößern","Vorheriges Album","Nächstes Album","Vorheriges Foto","Nächstes Foto","Fotos im Album","Nach oben"],
  es: ["Fotorreportajes","Abrir álbum","Todos los álbumes","Sobre la serie","Ampliar","Álbum anterior","Álbum siguiente","Foto anterior","Foto siguiente","Fotos del álbum","Volver arriba"],
  el: ["Φωτορεπορτάζ","Άνοιγμα άλμπουμ","Όλα τα άλμπουμ","Για τη σειρά","Μεγέθυνση","Προηγούμενο άλμπουμ","Επόμενο άλμπουμ","Προηγούμενη φωτογραφία","Επόμενη φωτογραφία","Φωτογραφίες του άλμπουμ","Στην κορυφή"],
  ar: ["تقارير مصورة","افتح الألبوم","جميع الألبومات","عن السلسلة","تكبير","الألبوم السابق","الألبوم التالي","الصورة السابقة","الصورة التالية","صور الألبوم","إلى الأعلى"],
};

export function galleryLabels(lang: Lang) {
  const [reports, open, all, about, expand, prevAlbum, nextAlbum, prevPhoto, nextPhoto, photos, top] = labels[lang];
  return { reports, open, all, about, expand, prevAlbum, nextAlbum, prevPhoto, nextPhoto, photos, top };
}

// Pass only the translated, public display fields to the browser.
export function galleryFrames(images: GalleryImageItem[]) {
  return images.map(image => ({
    src: image.src, thumbnailUrl: image.thumbnailUrl, railUrl: image.railUrl,
    width: image.width, height: image.height, rotation: image.rotation,
    alt: image.alt, caption: image.caption, creditDisplay: image.creditDisplay,
    downloadable: image.downloadable, watermark: image.watermark, aiData: image.credit?.aiData,
  }));
}
export type GalleryFrame = ReturnType<typeof galleryFrames>[number];

export function stripIndexes(images: Pick<GalleryFrame, "src">[]) {
  const indexes: number[] = [];
  const seen = new Set<string>();
  for (const [index, photo] of images.entries()) {
    if (!seen.has(photo.src)) indexes.push(index);
    seen.add(photo.src);
    if (indexes.length === 6) break;
  }
  return indexes;
}

export function readFrame(value: unknown, length: number) {
  const n = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : 0;
  return n >= 1 && n <= length ? n - 1 : 0;
}

export function frameCounter(index: number, length: number) {
  return [index + 1, length].map(n => String(n).padStart(2, "0")).join(" / ");
}

export function galleryPlace(place?: string) {
  return place?.split(/[.,،。\n]/u)[0].trim() || place;
}
