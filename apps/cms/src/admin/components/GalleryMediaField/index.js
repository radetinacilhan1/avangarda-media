import React, { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Button, Flex, ModalBody, ModalFooter, ModalHeader, ModalLayout, TextInput, Typography } from "@strapi/design-system";
import { getFetchClient, prefixFileUrlWithBackendUrl, useCMEditViewDataManager, useRBAC } from "@strapi/helper-plugin";
import styled, { createGlobalStyle } from "styled-components";
import { ARTICLE_UID, GALLERY_UID, galleryMediaIds, articleMediaIds, isArticlePhotoField, selectArticlePhoto, mediaId } from "../../gallery-workflow-utils";
import { createDebouncedGallerySearch, galleryReadRecovery, isReadAbort } from "../../gallery-read-recovery";
import { rotate, rotationAt } from "../../photo-editing";

const permissions = { read: [{ action: "plugin::upload.read", subject: null }] };
const PAGE_SIZE = 12;
// ModalLayout fixes its overlay at z-index 4 without a public overlay prop.
// Raise only the Portal containing our explicit dialog marker above the
// existing mobile toolbar. No Strapi classes or generated selectors are used.
const PickerPortalLayer = createGlobalStyle`
  body > div:has([data-avangarda-gallery-picker="true"]) {
    position: relative;
    z-index: 1100;
  }
`;
const Grid = styled.div`
  display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); gap: 12px; margin-top: 16px;
`;
const Card = styled.button`
  width: 100%; min-width: 0; padding: 8px; text-align: left; cursor: pointer;
  color: ${({ theme }) => theme.colors.neutral800}; background: ${({ theme }) => theme.colors.neutral0};
  border: 2px solid ${({ theme, $selected }) => $selected ? theme.colors.primary600 : theme.colors.neutral200}; border-radius: 4px;
  img { width: 100%; height: 130px; object-fit: contain; background: ${({ theme }) => theme.colors.neutral100}; }
  strong { display: block; margin: 8px 0; font-size: 14px; line-height: 1.4; overflow-wrap: anywhere; }
  &:focus-visible { outline: 3px solid ${({ theme }) => theme.colors.primary600}; outline-offset: 2px; }
`;
const Controls = styled.div`
  display: flex; flex-wrap: wrap; gap: 12px; align-items: end;
  > div:first-child { flex: 1; min-width: min(100%, 220px); }
`;
const Selection = styled.div`
  margin-top: 12px; color: ${({ theme }) => theme.colors.neutral800}; overflow-wrap: anywhere; line-height: 1.5;
`;

// Keep Strapi's upload picker, preview, filename and existing actions. A
// quarter turn swaps the available axes before object-fit measures the image.
const Preview = styled.div`
  position: relative;
  [aria-roledescription="slide"]:has(> img) {
    container-type: size; height: 156px; margin-block: 32px 40px;
  }
  [aria-roledescription="slide"] > img {
    image-orientation: from-image; object-fit: contain; flex-shrink: 0;
    width: 100%; height: 100%; transform: rotate(${({ $angle }) => $angle}deg);
  }
  @supports (height: 1cqh) {
    &[data-quarter-turn="true"] [aria-roledescription="slide"] > img {
      max-width: none; max-height: none; width: 100cqh; height: 100cqw;
    }
  }
`;
const RotationTools = styled.div`
  position: absolute; inset-inline-end: 8px; top: 26px;
  display: flex; align-items: center; gap: 4px;
  button {
    display: grid; place-items: center; min-width: 32px; height: 32px;
    padding: 4px; border: 1px solid ${({ theme }) => theme.colors.neutral300}; border-radius: 4px;
    background: ${({ theme }) => theme.colors.neutral0}; color: ${({ theme }) => theme.colors.neutral800};
    cursor: pointer; font-size: 12px; font-weight: 600;
  }
  button:hover { background: ${({ theme }) => theme.colors.neutral200}; }
  button:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
  @media (pointer: coarse) { button { min-width: 40px; height: 40px; } }
`;

function RotationButtons({ angle, setAngle }) {
  return <RotationTools role="group" aria-label={`Rotacija fotografije · ${angle}°`}>
    {angle !== 0 && <button type="button" aria-label="Vrati originalnu orijentaciju"
      title="Vrati originalnu orijentaciju" onClick={() => setAngle(0)}>{angle}° ×</button>}
    {[-90, 90].map((delta) => {
      const label = delta === -90 ? "Rotiraj 90° ulevo" : "Rotiraj 90° udesno";
      return <button key={delta} type="button" title={label} aria-label={label} onClick={() => setAngle(rotate(angle, delta))}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path transform={delta === 90 ? "translate(24 0) scale(-1 1)" : undefined}
            d="M3 4v6h6 M3.5 10A8.5 8.5 0 1 1 5 17" />
        </svg>
      </button>;
    })}
  </RotationTools>;
}

function ExistingPhotoPicker({ onClose, onSelect, value, galleryIds, usedLabel }) {
  const [query, setQuery] = useState("");
  const [request, setRequest] = useState({ query: "", page: 1, sequence: 0 });
  const [selected, setSelected] = useState(value || null);
  const [state, setState] = useState({ loading: true, debouncing: false, results: [], pagination: {}, error: "", retryAt: 0, waitStatus: null, diagnostic: null });
  const [clock, setClock] = useState(Date.now);
  const controller = useRef(null);
  const debounce = useRef(null);
  if (!debounce.current) debounce.current = createDebouncedGallerySearch({
    onCancel: () => controller.current?.abort(),
    onCommit: (value) => {
      setState((previous) => ({ ...previous, loading: true, debouncing: false, error: "" }));
      setRequest((previous) => ({ query: value.trim(), page: 1, sequence: previous.sequence + 1 }));
    },
  });
  const { allowedActions, isLoading: permissionsLoading } = useRBAC(permissions);
  const canRead = allowedActions.canRead;

  useEffect(() => () => { debounce.current.cancel(); controller.current?.abort(); }, []);

  useEffect(() => {
    if (state.retryAt <= Date.now()) return undefined;
    const timer = setInterval(() => {
      const current = Date.now();
      setClock(current);
      if (current >= state.retryAt) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [state.retryAt]);

  useEffect(() => {
    if (permissionsLoading || !canRead) return undefined;
    let active = true;
    const currentController = new AbortController();
    controller.current = currentController;
    setState((previous) => ({ ...previous, loading: true, debouncing: false, error: "", waitStatus: null }));
    const params = { page: request.page, pageSize: PAGE_SIZE, sort: "name:ASC", filters: { $and: [{ mime: { $startsWith: "image/" } }] } };
    // Same server-side search contract used by Strapi's native media picker.
    // No folder filter: searches include the whole library, not just this page.
    if (request.query) params._q = encodeURIComponent(request.query);
    galleryReadRecovery.read("/upload/files", ({ signal }) => getFetchClient().get("/upload/files", { params, signal }), {
      signal: currentController.signal,
      onWait: ({ retryAt, status }) => {
        if (active && !currentController.signal.aborted) {
          setClock(Date.now());
          setState((previous) => ({ ...previous, retryAt, waitStatus: status }));
        }
      },
    }).then(({ data }) => {
      if (!active || currentController.signal.aborted) return;
      setState({ loading: false, debouncing: false, results: data.results || [], pagination: data.pagination || {}, error: "", retryAt: 0, waitStatus: null, diagnostic: null });
    }).catch((error) => {
      if (!active || isReadAbort(error, currentController.signal)) return;
      const status = error?.status ?? error?.response?.status;
      const message = status === 403 ? "Nemate dozvolu za čitanje Media Library."
        : status === 429 ? "Media Library je privremeno ograničila broj zahteva. Sačekajte prikazani rok pre novog pokušaja. Izbor i unosi u obrascu su sačuvani."
          : "Media Library trenutno nije dostupna. Automatski pokušaji čitanja su završeni. Izbor i nesnimljeni unosi u obrascu su sačuvani.";
      setClock(Date.now());
      const headers = error?.response?.headers;
      const retryAfter = typeof headers?.get === "function" ? headers.get("retry-after") : headers?.["retry-after"] ?? headers?.["Retry-After"];
      const diagnostic = { status, retryAfter: retryAfter == null ? "nije poslat" : String(retryAfter).slice(0, 120), time: new Date().toISOString(), attempts: error?.attempts || 0 };
      setState((previous) => ({ ...previous, loading: false, debouncing: false, error: message, retryAt: error?.retryAt || 0, waitStatus: status, diagnostic }));
    });
    return () => { active = false; currentController.abort(); };
  }, [request, canRead, permissionsLoading]);

  const commitSearch = (value = query, force = false) => {
    const scheduled = debounce.current.hasPending();
    debounce.current.cancel();
    const trimmed = value.trim();
    if (!force && !scheduled && request.query === trimmed && !state.error && !controller.current?.signal.aborted) return;
    debounce.current.flush(trimmed);
  };
  const changeQuery = (value) => {
    setQuery(value);
    setState((previous) => ({ ...previous, loading: true, debouncing: true, error: "" }));
    debounce.current.schedule(value);
  };
  const changePage = (direction) => {
    if (state.loading) return;
    debounce.current.cancel();
    controller.current?.abort();
    setState((previous) => ({ ...previous, loading: true, debouncing: false, error: "" }));
    setRequest((previous) => ({ ...previous, page: previous.page + direction, sequence: previous.sequence + 1 }));
  };
  const secondsRemaining = Math.max(0, Math.ceil((state.retryAt - clock) / 1000));
  const pageCount = state.pagination.pageCount || 1;
  return <ModalLayout data-avangarda-gallery-picker="true" onClose={onClose} labelledBy="gallery-photo-picker-title">
    <PickerPortalLayer />
    <ModalHeader><Typography as="h2" fontWeight="bold" id="gallery-photo-picker-title">Pretraži postojeće fotografije</Typography></ModalHeader>
    <ModalBody>
      <Typography as="p">Fotografije su već uploadovane u Media Library. Izaberite fajl za ovaj red; ponovno korišćenje ne pravi novi upload.</Typography>
      <Controls style={{ marginTop: 16 }}>
        <TextInput name="gallery-media-search" label="Naziv fajla, alt tekst ili opis" placeholder="Pretraži celu Media Library" value={query} onChange={(event) => changeQuery(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter") { event.preventDefault(); event.stopPropagation(); if (!state.loading || state.debouncing) commitSearch(); }
        }} />
        <Button type="button" disabled={state.loading && !state.debouncing} onClick={() => commitSearch()}>Pretraži</Button>
        <Button type="button" variant="tertiary" onClick={() => { setQuery(""); commitSearch(""); }}>Poništi pretragu</Button>
      </Controls>
      <Selection aria-live="polite">{selected?.name ? <>Izabrano: <strong>{selected.name}</strong>{galleryIds.has(mediaId(selected)) && <> · {usedLabel}</>}</> : "Još nije izabrana fotografija."}</Selection>
      {!permissionsLoading && !canRead && <Typography as="p" textColor="danger600" role="alert">Nemate dozvolu za čitanje Media Library.</Typography>}
      {state.error && <div role="alert">
        <Typography as="p" textColor="danger600">{state.error}</Typography>
        <Button type="button" variant="secondary" disabled={secondsRemaining > 0 || state.loading} onClick={() => commitSearch(query, true)}>Pokušaj ponovo</Button>
        {state.diagnostic && <details style={{ marginTop: 12 }}><summary>Detalji za podršku</summary><Typography as="p" variant="pi">GET /upload/files · HTTP {state.diagnostic.status || "bez odgovora"} · Retry-After: {state.diagnostic.retryAfter} · Pokušaja: {state.diagnostic.attempts} · {state.diagnostic.time}</Typography></details>}
      </div>}
      {secondsRemaining > 0 && <Typography as="p" role="status">{state.waitStatus === 429 ? "Ograničenje zahteva" : "Servis privremeno nije dostupan"}: sledeći pokušaj za {secondsRemaining} s.</Typography>}
      {((canRead && state.loading) || permissionsLoading) && <Typography as="p" role="status">{state.debouncing ? "Priprema pretrage…" : "Učitavanje fotografija…"}</Typography>}
      {!state.loading && !state.error && canRead && <>
        <Grid aria-label="Rezultati pretrage fotografija">{state.results.map((asset) => {
          const isSelected = mediaId(selected) === mediaId(asset);
          const thumbnail = asset.formats?.thumbnail?.url || asset.formats?.small?.url || asset.url;
          return <Card key={asset.id} type="button" $selected={isSelected} aria-pressed={isSelected} onClick={() => setSelected(asset)}>
            {thumbnail && <img src={prefixFileUrlWithBackendUrl(thumbnail)} alt="" loading="lazy" decoding="async" />}
            <strong>{asset.name}</strong>
            {galleryIds.has(mediaId(asset)) ? <Badge>{usedLabel}</Badge> : <Typography variant="pi">U Media Library</Typography>}
            {isSelected && <Typography as="p" variant="pi" fontWeight="bold">Izabrana za ovaj red</Typography>}
          </Card>;
        })}</Grid>
        {state.results.length === 0 && <Typography as="p" role="status">Nema fotografija za ovu pretragu.</Typography>}
        <Flex gap={3} justifyContent="center" wrap="wrap" style={{ marginTop: 16 }}>
          <Button type="button" variant="tertiary" disabled={state.loading || request.page <= 1} onClick={() => changePage(-1)}>Prethodna</Button>
          <Typography>Stranica {request.page} / {pageCount} · {state.pagination.total || 0} fotografija</Typography>
          <Button type="button" variant="tertiary" disabled={state.loading || request.page >= pageCount} onClick={() => changePage(1)}>Sledeća</Button>
        </Flex>
      </>}
    </ModalBody>
    <ModalFooter startActions={<Button type="button" variant="tertiary" onClick={onClose}>Otkaži</Button>} endActions={<Button type="button" disabled={!selected || !canRead} onClick={() => onSelect(selected)}>Koristi izabranu fotografiju</Button>} />
  </ModalLayout>;
}

export function createGalleryMediaField(NativeMedia) {
  return forwardRef(function GalleryMediaField(props, ref) {
    const { slug, modifiedData, onChange, isCreatingEntry, createActionAllowedFields, updateActionAllowedFields } = useCMEditViewDataManager();
    const [open, setOpen] = useState(false);
    const article = slug === ARTICLE_UID && isArticlePhotoField(props.name);
    const usedIds = useMemo(() => article ? articleMediaIds(modifiedData) : galleryMediaIds(modifiedData?.images),
      [article, modifiedData?.images, modifiedData?.cover, modifiedData?.coverMeta, modifiedData?.bodyImages, modifiedData?.imageCredits]);
    const gallery = slug === GALLERY_UID && (props.name === "shareImage" || /^images\.\d+\.image$/.test(props.name));
    if (!article && !gallery) return <NativeMedia {...props} ref={ref} />;
    const value = Array.isArray(props.value) ? props.value[0] : props.value;
    const writable = isCreatingEntry ? createActionAllowedFields : updateActionAllowedFields;
    const canEditCover = Array.isArray(writable) && writable.includes("cover");
    const { path, angle, writable: canRotate } = rotationAt(props.name, modifiedData, writable);
    const coverDetails = props.name === "coverMeta.image";
    const mismatch = coverDetails && mediaId(value) !== mediaId(modifiedData.cover);
    const shownAngle = mismatch ? 0 : angle;
    const setAngle = (next) => onChange({ target: { name: path, type: "integer", value: next } });
    const select = (event) => {
      // A replacement starts at its own orientation. Clearing the optional
      // cover details image does not remove or reset the actual cover.
      const next = event.target.value;
      const previous = coverDetails ? modifiedData.cover : value;
      if (canRotate && angle && (!coverDetails || (next && canEditCover)) && mediaId(next) !== mediaId(previous)) setAngle(0);
      if (!article) return props.onChange(event);
      const [field, ...related] = selectArticlePhoto(props.name, event.target.value, modifiedData, canEditCover);
      props.onChange(field);
      for (const change of related) onChange(change);
    };
    return <>
      <div style={{ marginBottom: 12 }}>
        {article && value?.name && <Typography as="p" fontWeight="bold" style={{ overflowWrap: "anywhere" }}>Izabrana fotografija: {value.name}</Typography>}
        {article && props.name === "coverMeta.image" && <Typography as="p" style={{ marginBlock: 8 }}>{canEditCover ? "Izbor fotografije ovde menja i naslovnu fotografiju članka. Proverite potpis i opis." : "Naslovnu fotografiju menja urednik koji može da uređuje to polje."}</Typography>}
        <Button id={props.name} type="button" variant="secondary" aria-invalid={Boolean(props.error)} disabled={props.disabled} onClick={() => setOpen(true)}>Pretraži postojeće fotografije</Button>
      </div>
      <Preview $angle={shownAngle} data-quarter-turn={shownAngle % 180 !== 0}>
        <NativeMedia {...props} onChange={select} ref={ref} />
        {value?.url && !props.disabled && !mismatch && canRotate && <RotationButtons angle={angle} setAngle={setAngle} />}
      </Preview>
      {open && <ExistingPhotoPicker value={value} galleryIds={usedIds} usedLabel={article ? "Već u ovom članku" : "Već u ovoj galeriji"} onClose={() => setOpen(false)} onSelect={(asset) => {
        select({ target: { name: props.name, value: asset } });
        setOpen(false);
      }} />}
    </>;
  });
}
