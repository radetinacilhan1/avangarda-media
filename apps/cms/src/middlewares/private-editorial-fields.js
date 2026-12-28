"use strict";

const { aiValue, publicEmphasis } = require("../reader-fields");

const privateFields = new Set(["homepagePlacement", "headlineState", "internalName", "adminLabel", "editorNote", "editor_note"]);

// Avangarda's custom public controllers intentionally return EntityService
// records directly. Remove server/editor-only attributes everywhere,
// including nested related-article populations, without changing admin output.
function removePrivateEditorialFields(value) {
  if (Array.isArray(value)) return value.map(removePrivateEditorialFields);
  if (!value || typeof value !== "object" || value instanceof Date || Buffer.isBuffer(value)) return value;
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !privateFields.has(key))
    .map(([key, item]) => {
      if (key === "aiData") {
        const ai = aiValue(item);
        return [key, ai?.status === "yes" ? ai : undefined];
      }
      if (key === "emphasis") return [key, publicEmphasis(item, value)];
      // Even partial component projections must prove the note is public.
      // Keep the false flag so the frontend also suppresses its default copy.
      if (key === "publicationNote" && item != null && item.isVisible !== true) {
        return [key, { isVisible: false }];
      }
      return [key, removePrivateEditorialFields(item)];
    }));
}

// Redacting the output alone would still let public filters and sort order
// disclose information about a note. Check relation queries at every depth.
const noteField = /\b(?:editor_?note|ai_?data|emphasis)\b/i;
const publicationField = /\bpublication_?note\b/i;
function usesPrivateNote(value, option) {
  if (Array.isArray(value)) return value.some(item => usesPrivateNote(item, option));
  if (value && typeof value === "object") {
    return Object.entries(value).some(([key, item]) => noteField.test(key)
      || (option !== "populate" && publicationField.test(key))
      || usesPrivateNote(item, key));
  }
  if (typeof value !== "string") return false;
  if (option === "sort" || option === "orderBy" || option === "select") return noteField.test(value) || publicationField.test(value);
  // A regular fields=title,editorNote projection is safe to redact below.
  // Reject renamed or qualified selectors that could hide the field name.
  return option === "fields" && value.split(",").some(field => noteField.test(field) && !["editorNote","aiData","emphasis"].includes(field.trim()));
}

module.exports = () => async (ctx, next) => {
  if (!/^\/api(?:\/|$)/i.test(ctx.path)) return next();
  if (usesPrivateNote(ctx.query)) return ctx.badRequest("Invalid public field.");
  await next();
  ctx.body = removePrivateEditorialFields(ctx.body);
};
module.exports.removePrivateEditorialFields = removePrivateEditorialFields;
