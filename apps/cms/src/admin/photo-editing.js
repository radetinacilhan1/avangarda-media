"use strict";

const CREDIT_INPUT = "avangarda-photo-credit";
const CREDIT_FIELDS = {
  creditType: "Vrsta autorstva",
  authorName: "Autor fotografije",
  sourceName: "Naziv izvora",
  sourceUrl: "Adresa izvora",
  year: "Godina fotografije",
  photoDate: "Datum fotografije",
  license: "Licenca",
  copyrightNotice: "Autorska prava",
  showCredit: "Prikaži potpis",
};

function canEdit(allowed, section, key) {
  // Match Content Manager's permission check for a component or its individual fields.
  return Array.isArray(allowed) && (allowed.includes(section) || allowed.includes(`${section}.${key}`));
}

function rotationAt(name, data, allowed) {
  let path, writable, value;
  if (name === "cover" || name === "coverMeta.image") {
    path = "coverMeta.rotation";
    writable = canEdit(allowed, "coverMeta", "rotation");
    value = data.coverMeta?.rotation;
  } else if (name === "shareImage") {
    path = "shareImageRotation";
    writable = allowed?.includes(path);
    value = data[path];
  } else {
    const [group, index] = name.split(".");
    path = `${group}.${index}.rotation`;
    writable = canEdit(allowed, group, "rotation");
    value = data[group]?.[index]?.rotation;
  }
  return { path, writable, angle: [90, 180, 270].includes(Number(value)) ? Number(value) : 0 };
}

function rotate(angle, delta) {
  return (angle + delta + 360) % 360;
}

function empty(value) {
  return value == null || (typeof value === "string" && !value.trim());
}

// Treat year and the optional more precise date as one coherent fact. A
// year-only source never silently discards another photo's month or day.
function copyCredits(rows, source, sourceIndex, fields, replace) {
  let count = 0;
  let protectedDates = 0;
  const keys = Object.keys(CREDIT_FIELDS).filter((key) => fields.includes(key) && !empty(source[key]));
  const next = rows.map((row, index) => {
    if (!row || index === sourceIndex) return row;
    const changes = {};
    for (const key of keys) {
      if (key === "photoDate") {
        const dateYear = Number(source.photoDate.slice(0, 4));
        if (!replace && (!empty(row.photoDate) || (!empty(row.year) && Number(row.year) !== dateYear))) continue;
        if (row.photoDate !== source.photoDate) changes.photoDate = source.photoDate;
        if (Number(row.year) !== dateYear) changes.year = dateYear;
      } else if (key === "year") {
        if (keys.includes("photoDate") || Number(source.year) === Number(row.year)) continue;
        if (!empty(row.photoDate)) {
          protectedDates++;
          continue;
        }
        if (replace || empty(row.year)) changes.year = source.year;
      } else if ((replace || empty(row[key])) && row[key] !== source[key]) {
        changes[key] = source[key];
      }
    }
    if (!Object.keys(changes).length) return row;
    count++;
    return { ...row, ...changes };
  });
  return { rows: next, count, protectedDates };
}

function localDateString(date) {
  if (!date) return null;
  // Strapi's calendar returns local midnight. ISO conversion would shift the
  // day in Belgrade and other time zones east of UTC.
  return [String(date.getFullYear()).padStart(4, "0"), String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")].join("-");
}

// Native DatePicker otherwise derives omitted parts from the highlighted
// calendar day. Never interpret a partially typed date as an exact date.
function completeDate(text) {
  const match = /^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\.?$/.exec(text);
  if (!match) return false;
  const [, day, month, year] = match.map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day;
}

module.exports = { CREDIT_INPUT, CREDIT_FIELDS, canEdit, rotationAt, rotate, empty, copyCredits, localDateString, completeDate };
