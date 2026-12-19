import React, { useEffect, useRef, useState } from "react";
import { useCMEditViewDataManager } from "@strapi/helper-plugin";
import { useIntl } from "react-intl";
import styled from "styled-components";
import { ARTICLE_UID, GALLERY_UID, mediaId, imageLabel, focusGalleryField, galleryErrorEntries, galleryGeneralErrors } from "../../gallery-workflow-utils";
import GalleryWriteRecovery from "../GalleryWriteRecovery";

const Panel = styled.section`
  margin-top: 16px;
  padding: 16px;
  border: 1px solid ${({ theme }) => theme.colors.neutral200};
  border-radius: 4px;
  background: ${({ theme }) => theme.colors.neutral0};
  color: ${({ theme }) => theme.colors.neutral800};
  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
  h2 { font-weight: 700; margin-bottom: 8px; }
  ul { padding-left: 20px; list-style: disc; }
  button { color: ${({ theme }) => theme.colors.danger600}; text-align: left; background: none; border: 0; text-decoration: underline; min-height: 44px; padding: 4px 0; cursor: pointer; }
  p + p { margin-top: 8px; }
`;

const labels = {
  image: "Fotografija", internalName: "Interni naziv fotografije", matchUrl: "Adresa fotografije",
  altText: "Alt tekst", caption: "Opis fotografije", layout: "Raspored fotografije",
  insertAfterParagraph: "Pozicija posle pasusa", creditType: "Vrsta kredita", authorName: "Autor fotografije",
  sourceName: "Izvor", sourceUrl: "Adresa izvora", license: "Licenca", year: "Godina", copyrightNotice: "Autorska prava",
  photoDate: "Datum fotografije", rotation: "Rotacija", shareImageRotation: "Rotacija slike za deljenje",
  title: "Naslov", slug: "Slug", galleryDate: "Datum događaja", description: "Opis galerije",
};

function fieldLabel(path) {
  const field = path.split(".").pop();
  const base = field.replace(/_(en|tr|fr|de|es|el|ar)$/, "");
  const language = field === base ? "" : ` (${field.slice(-2).toUpperCase()})`;
  return `${labels[base] || base}${language}`;
}

export default function GalleryWorkflow() {
  const { slug, modifiedData, initialData, onChange, formErrors } = useCMEditViewDataManager();
  const { formatMessage } = useIntl();
  const initialized = useRef(null);
  const [focusStatus, setFocusStatus] = useState("");
  const images = modifiedData?.images;

  useEffect(() => {
    if (slug !== GALLERY_UID || !Array.isArray(images)) return;
    const identity = initialData;
    const firstPass = initialized.current !== identity;
    if (firstPass) initialized.current = identity;
    let changed = false;
    const labelledImages = images.map((row, index) => {
      const label = imageLabel(row, index);
      if (row.adminLabel === label) return row;
      changed = true;
      return { ...row, adminLabel: label };
    });
    if (changed) onChange({ target: { name: "images", value: labelledImages, type: "json" } }, firstPass);
  }, [slug, images, initialData, onChange]);

  // Update only the private label leaf. Replacing a whole repeatable component
  // from an effect can replay a stale copy of its image while the editor is saving.
  useEffect(() => {
    if (slug !== ARTICLE_UID) return;
    for (const key of ["bodyImages", "imageCredits"]) {
      (modifiedData?.[key] || []).forEach((row, index) => {
        const label = imageLabel(row, index);
        if (row.adminLabel === label) return;
        const initial = initialData?.[key]?.[index];
        const sameRow = initial?.id != null && initial.id === row.id && mediaId(initial.image) === mediaId(row.image)
          && (initial.internalName || "") === (row.internalName || "");
        onChange({ target: { name: `${key}.${index}.adminLabel`, value: label, type: "string" } }, sameRow);
      });
    }
  }, [slug, modifiedData?.bodyImages, modifiedData?.imageCredits, initialData, onChange]);

  if (slug === ARTICLE_UID) {
    const cta = modifiedData?.cta;
    const hasLabel = cta && Object.entries(cta).some(([key, value]) => /^label(?:_|$)/.test(key) && typeof value === "string" && value.trim());
    const raw = typeof cta?.url === "string" ? cta.url.trim() : "";
    const validUrl = (() => {
      if (!raw || /[\\\u0000-\u001f\u007f]/.test(raw) || raw.startsWith("//") || !/^(?:\/|https?:\/\/)/i.test(raw)) return false;
      try { const u = new URL(raw, "https://avangarda.media"); return !u.username && !u.password && !u.pathname.startsWith("//"); } catch { return false; }
    })();
    const mismatch = mediaId(modifiedData?.coverMeta?.image) && mediaId(modifiedData.coverMeta.image) !== mediaId(modifiedData?.cover);
    if (!mismatch && !(hasLabel && !validUrl) && !(raw && !hasLabel)) return null;
    return <Panel aria-label="Napomene za članak" role="status">
      {hasLabel && !validUrl && <p><strong>Link na kraju članka:</strong> tekst je unet. U polje „URL” upišite adresu članka (npr. /sr/a/…) ili punu https adresu. Bez ispravne adrese link neće biti prikazan.</p>}
      {raw && !hasLabel && <p><strong>Link na kraju članka:</strong> unesite i tekst koji čitalac treba da vidi.</p>}
      {mismatch && <p>Fotografija u podacima o naslovnoj razlikuje se od izabrane naslovne. Proverite fajl, potpis i opis pre objave.</p>}
    </Panel>;
  }
  if (slug !== GALLERY_UID) return null;
  const knownFields = new Set(Object.keys({ ...initialData, ...modifiedData }));
  const errors = galleryErrorEntries(formErrors).filter(([path]) => knownFields.has(path.split(".")[0]));
  const generalErrors = galleryGeneralErrors(formErrors, knownFields);
  const errorMessage = (error) => {
    if (typeof error === "string") return error;
    const fallback = error.defaultMessage || error.message || error.id || "Proverite vrednost ovog polja.";
    return formatMessage({ id: error.id || fallback, defaultMessage: fallback }, error.values);
  };
  return <Panel aria-label="Pomoć za fotografije galerije">
    <h2>Fotografije galerije</h2>
    <p>Za postojeći fajl koristite „Pretraži postojeće fotografije” u redu fotografije. Nije potreban ponovni upload. Oznaka „Već u ovoj galeriji” prepoznaje isti fajl po media ID-ju.</p>
    <GalleryWriteRecovery generalMessages={generalErrors.map(errorMessage)} hasFieldErrors={errors.length > 0} />
    {errors.length > 0 && <div role="alert">
      <h2 style={{ marginTop: 12 }}>Proverite označena polja ({errors.length})</h2>
      <ul>{errors.map(([path, error]) => {
        const match = /^images\.(\d+)\./.exec(path);
        const prefix = match ? `Fotografija ${String(Number(match[1]) + 1).padStart(2, "0")} · ` : "";
        const message = errorMessage(error);
        const labelledMessage = /^(?:Fotografija\s+\d+\s*[·:—-]|[^:]+:)/.test(message) ? message : `${prefix}${fieldLabel(path)}: ${message}`;
        return <li key={path}><button type="button" onClick={() => {
          const unavailable = "Polje trenutno nije dostupno. Otvorite odgovarajući red; svi nesnimljeni unosi su sačuvani u formi.";
          const found = focusGalleryField(path, document, window.requestAnimationFrame.bind(window), (focused) => setFocusStatus(focused ? "" : unavailable));
          if (!found) setFocusStatus(unavailable);
        }}>{labelledMessage}</button></li>;
      })}</ul>
    </div>}
    {focusStatus && <p role="status">{focusStatus}</p>}
  </Panel>;
}
