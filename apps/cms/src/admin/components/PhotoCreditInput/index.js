import React, { forwardRef, useState } from "react";
import {
  Button, DatePicker, ModalBody, ModalFooter, ModalHeader, ModalLayout,
  SingleSelect, SingleSelectOption, Textarea, TextInput, ToggleInput, Typography,
} from "@strapi/design-system";
import { useCMEditViewDataManager } from "@strapi/helper-plugin";
import styled, { createGlobalStyle } from "styled-components";
import { CREDIT_FIELDS, canEdit, copyCredits, empty, localDateString, completeDate } from "../../photo-editing";

const ActionRow = styled.div`
  display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; margin-top: 6px;
  color: ${({ theme }) => theme.colors.neutral700};
  font-size: 12px; line-height: 1.5;
`;
const Action = styled.button`
  display: inline-flex; align-items: center; gap: 5px; min-height: 28px;
  border: 0; border-radius: 3px; background: none; padding: 4px 0; color: inherit;
  font: inherit; font-weight: 600; cursor: pointer; text-align: start;
  &:hover, &:focus-visible { color: ${({ theme }) => theme.colors.neutral900}; text-decoration: underline; }
  &:disabled { opacity: .5; cursor: default; text-decoration: none; }
  @media (pointer: coarse) { min-height: 40px; }
`;
const DateFields = styled.div`
  display: grid; gap: 12px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 172px), 1fr));
  > * { min-width: 0; }
  input { min-width: 0; width: 100%; }
  input[type="month"] { color-scheme: ${({ theme }) => theme.colors.neutral0 === "#ffffff" ? "light" : "dark"}; }
`;
const PortalLayer = createGlobalStyle`
  body > div:has([data-avangarda-credits-dialog]) { position: relative; z-index: 1100; }
`;
const Options = styled.div`
  display: grid; gap: 14px; color: ${({ theme }) => theme.colors.neutral800};
  font-size: 14px; line-height: 1.5; overflow-wrap: anywhere;
  label { display: flex; align-items: center; gap: 10px; cursor: pointer; }
  input { width: 16px; height: 16px; flex: none; }
  fieldset { display: grid; gap: 12px; margin: 0; padding: 16px; border-radius: 4px;
    border: 1px solid ${({ theme }) => theme.colors.neutral200}; }
  strong { font-weight: 600; }
`;

const groups = {
  images: "Fotografije galerije",
  imageCredits: "Fotografije i potpisi",
  bodyImages: "Fotografije u tekstu",
};

// Enter accepts typed dates in the same way as leaving the input. Keep
// explicit Save/Publish actions in the toolbar in control of persistence.
function finishInput(event) {
  if (event.key !== "Enter" || event.currentTarget.getAttribute("aria-expanded") === "true") return;
  event.preventDefault();
  event.currentTarget.blur();
}

function writableFields(allowed, group, field) {
  return Object.keys(CREDIT_FIELDS).filter((key) =>
    (!field || field === key) && canEdit(allowed, group, key)
    && (key !== "photoDate" || canEdit(allowed, group, "year")));
}

function ApplyDialog({ field, group, index, source, data, allowed, onChange, close }) {
  const [replace, setReplace] = useState(false);
  const [both, setBoth] = useState(false);
  const other = group === "bodyImages" ? "imageCredits" : "bodyImages";
  const keys = writableFields(allowed, group, field).filter((key) => !empty(source[key]));
  const secondary = group !== "images" && data[other]?.length
    ? writableFields(allowed, other, field).filter((key) => keys.includes(key)) : [];
  const targets = both && secondary.length ? [group, other] : [group];
  const plans = targets.map((name) => {
    const own = name === group;
    return { name, ...copyCredits(data[name], source, own ? index : -1, own ? keys : secondary, replace) };
  });
  const count = plans.reduce((total, plan) => total + plan.count, 0);
  const protectedDates = plans.reduce((total, plan) => total + plan.protectedDates, 0);
  const confirm = () => {
    // A single form update per list, including on galleries with hundreds of rows.
    for (const plan of plans) {
      if (plan.count) onChange({ target: { name: plan.name, value: plan.rows, type: "json" } });
    }
    close(count);
  };
  return <ModalLayout data-avangarda-credits-dialog="true" onClose={() => close()} labelledBy="photo-credit-dialog-title">
    <PortalLayer />
    <ModalHeader><Typography as="h2" fontWeight="bold" id="photo-credit-dialog-title">
      {field ? CREDIT_FIELDS[field] : "Primeni sve podatke o autorstvu"}
    </Typography></ModalHeader>
    <ModalBody>
      <Options>
        <p>{groups[group]} · Fotografija {index + 1}</p>
        <div>{keys.map((key) => <p key={key}><strong>{CREDIT_FIELDS[key]}</strong> · {
          key === "showCredit" ? source[key] ? "Da" : "Ne" : source[key]
        }</p>)}</div>
        {secondary.length > 0 && <label><input type="checkbox" checked={both} onChange={(e) => setBoth(e.target.checked)} />
          Uključi i „{groups[other]}” u ovom članku</label>}
        <fieldset>
          <label><input type="radio" name="credit-mode" checked={!replace} onChange={() => setReplace(false)} />
            Popuni samo prazna polja</label>
          <label><input type="radio" name="credit-mode" checked={replace} onChange={() => setReplace(true)} />
            Zameni postojeće vrednosti</label>
        </fieldset>
        {protectedDates > 0 && <p>Broj sačuvanih preciznijih datuma sa drugom godinom · {protectedDates}</p>}
        <p role="status"><strong>Broj fotografija koje će se promeniti · {count}</strong></p>
        {replace && count > 0 && <p>Potvrdite zamenu. Različiti unosi u izabranim poljima biće zamenjeni.</p>}
        <p>Prazne vrednosti se preskaču. Izmene važe samo za ovaj zapis i čuvaju se dugmetom Save.</p>
      </Options>
    </ModalBody>
    <ModalFooter startActions={<Button type="button" variant="tertiary" onClick={() => close()}>Otkaži</Button>}
      endActions={<Button type="button" disabled={!count} onClick={confirm} variant={replace ? "danger" : "default"}>
        {replace ? "Potvrdi zamenu" : "Popuni prazna polja"}</Button>} />
  </ModalLayout>;
}

const PhotoDate = forwardRef(function PhotoDate({ name, value, change, disabled, error }, ref) {
  const exact = value?.length === 10;
  const currentYear = new Date().getUTCFullYear();
  const selectedYear = Number(value?.slice(0, 4)) || currentYear;
  const firstYear = Math.min(selectedYear, currentYear - 200);
  const lastYear = Math.max(selectedYear, currentYear + 15);
  const [invalid, setInvalid] = useState(0);
  const guard = (event) => {
    const text = event.currentTarget.value;
    if (text && !completeDate(text)) {
      event.preventDefault();
      setInvalid((attempt) => attempt + 1);
    } else if (text) {
      // Strapi clamps typed dates to its dropdown bounds on blur. Keep the
      // precise input and expand the dropdown for older archival records.
      const [day, month, year] = text.split(".").map(Number);
      if (year < firstYear || year > lastYear) {
        event.preventDefault();
        update(localDateString(new Date(year, month - 1, day)));
      }
    }
  };
  const update = (date) => {
    setInvalid(0);
    change(date);
  };
  return <DateFields>
    <TextInput name={`${name}-month`} id={`${name}-month`} type="month" label="Mesec i godina" disabled={disabled || exact}
      placeholder="2026-10" min="0001-01" max="9999-12" value={value?.slice(0, 7) || ""}
      onKeyDown={finishInput} onChange={(event) => update(event.target.value || null)} />
    <DatePicker key={invalid} ref={ref} name={name} id={name} label="Datum fotografije" calendarLabel="Datum nastanka fotografije"
      disabled={disabled} error={error || (invalid ? "Datum nije promenjen. Unesite ceo datum, npr. 25.10.2026." : undefined)}
      locale="sr-Latn-RS" clearLabel="Ukloni datum" monthSelectLabel="Mesec" yearSelectLabel="Godina"
      minDate={new Date(Date.UTC(firstYear, 0, 1))} maxDate={new Date(Date.UTC(lastYear, 11, 31))}
      onBlur={guard} onKeyDown={(event) => {
        if (event.key !== "Enter") return;
        if (event.currentTarget.getAttribute("aria-expanded") === "true") guard(event);
        else finishInput(event);
      }}
      pattern="[0-9]{1,2}[.][0-9]{1,2}[.][0-9]{4}[.]?"
      selectedDate={exact ? new Date(`${value}T00:00:00Z`) : undefined}
      onChange={(date) => { if (date || exact) update(localDateString(date)); }} onClear={() => update(null)} />
  </DateFields>;
});

export default forwardRef(function PhotoCreditInput(props, ref) {
  const { name, attribute, value, disabled, error, onChange } = props;
  const { modifiedData, isCreatingEntry, createActionAllowedFields, updateActionAllowedFields } = useCMEditViewDataManager();
  const [dialog, setDialog] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [group, position] = name.split(".");
  const field = name.split(".").pop();
  const index = Number(position);
  const allowed = isCreatingEntry ? createActionAllowedFields : updateActionAllowedFields;
  const data = modifiedData[group];
  const repeatable = Array.isArray(data);
  const row = repeatable ? data[index] : data;
  const bulk = repeatable && !disabled && (data.length > 1 ||
    (group !== "images" && modifiedData[group === "bodyImages" ? "imageCredits" : "bodyImages"]?.length > 0));
  const locked = disabled || !writableFields(allowed, group, field).length;
  const change = (next) => {
    if (locked) return;
    onChange({ target: { name, value: next } });
    if (field === "photoDate" && next && /^\d{4}-\d{2}(-\d{2})?$/.test(next)) {
      const year = Number(next.slice(0, 4));
      if (row.year !== year) onChange({ target: { name: name.replace(/photoDate$/, "year"), value: year } });
    }
    setFeedback("");
  };
  const input = { name, id: name, label: CREDIT_FIELDS[field], disabled: locked, error };
  const renderInput = () => {
    if (field === "year") return <TextInput {...input} ref={ref} type="text" inputMode="numeric" maxLength={4}
      onKeyDown={finishInput} placeholder="2026" value={value ?? ""} disabled={locked || Boolean(row?.photoDate)}
      onChange={(e) => { if (/^\d{0,4}$/.test(e.target.value)) change(e.target.value ? Number(e.target.value) : null); }} />;
    if (field === "photoDate") return <PhotoDate {...input} ref={ref} value={value} change={change} />;
    if (field === "showCredit") return <ToggleInput {...input} ref={ref} checked={value ?? null}
      onLabel="Da" offLabel="Ne" onChange={(e) => change(e.target.checked)} />;
    if (field === "creditType") return <SingleSelect {...input} ref={ref} value={value || ""} placeholder="Izaberite"
      onChange={change} onClear={() => change(null)} clearLabel="Ukloni izbor">
      {attribute.enum.map((item) => <SingleSelectOption key={item} value={item}>{item}</SingleSelectOption>)}
    </SingleSelect>;
    return <Textarea {...input} ref={ref} value={value ?? ""} onChange={(e) => change(e.target.value || null)} />;
  };
  const close = (count) => {
    setDialog(null);
    if (count) setFeedback(`Promenjeno u obrascu · ${count}`);
  };
  return <>
    {renderInput()}
    <ActionRow>
      {bulk && !locked && <Action type="button" aria-label={`Primeni na sve · ${CREDIT_FIELDS[field]}`}
        disabled={empty(value)} onClick={() => setDialog(field)}>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4">
          <rect x="5" y="5" width="9" height="9" rx="1.5" />
          <path d="M2 11V3.5A1.5 1.5 0 0 1 3.5 2H11" />
        </svg>Primeni na sve
      </Action>}
      {field === "photoDate" && !locked && (value
        ? <Action type="button" onClick={() => change(null)}>Zadrži samo godinu</Action>
        : <span>Unesite samo poznati deo datuma.</span>)}
      {bulk && field === "copyrightNotice" && <Button type="button" variant="secondary" onClick={() => setDialog("all")}>
        Primeni sve podatke o autorstvu</Button>}
      {feedback && <span role="status">{feedback}</span>}
    </ActionRow>
    {dialog && bulk && row && <ApplyDialog field={dialog === "all" ? null : dialog} group={group} index={index}
      source={row} data={modifiedData} allowed={allowed} onChange={onChange} close={close} />}
  </>;
});
