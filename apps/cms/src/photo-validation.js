"use strict";

const { errors } = require("@strapi/utils");
const ARTICLE = "api::article.article";
const GALLERY = "api::gallery.gallery";

// Run before Strapi writes any child components. Never infer a missing
// calendar unit, or change the legacy year when the date is cleared.
function preparePhotos(uid, data) {
  if (!data || (uid !== ARTICLE && uid !== GALLERY)) return;
  const issues = [];
  function checkAngle(value, path) {
    if (value != null && ![0, 90, 180, 270].includes(value)) {
      issues.push({ path, message: "Izaberi rotaciju u koracima od 90°.", name: "ValidationError" });
    }
  }
  function prepare(row, path) {
    if (!row || typeof row !== "object") return;
    checkAngle(row.rotation, [...path, "rotation"]);
    const value = row.photoDate;
    if (value == null) return;
    if (value === "") {
      row.photoDate = null;
      return;
    }
    const match = typeof value === "string" && /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.exec(value);
    if (!match || Number(match[1]) === 0 || (match[3] && new Date(value).toISOString().slice(0, 10) !== value)) {
      issues.push({ path: [...path, "photoDate"], message: "Unesi ispravan mesec i godinu ili ceo datum.", name: "ValidationError" });
      return;
    }
    row.year = Number(match[1]);
  }
  if (uid === ARTICLE) prepare(data.coverMeta, ["coverMeta"]);
  else checkAngle(data.shareImageRotation, ["shareImageRotation"]);
  for (const field of uid === GALLERY ? ["images"] : ["imageCredits", "bodyImages"]) {
    if (Array.isArray(data[field])) data[field].forEach((row, index) => prepare(row, [field, index]));
  }
  if (issues.length) throw new errors.ValidationError("Proveri podatke o fotografijama.", { errors: issues });
}

function installPhotoValidation(app) {
  app.entityService.decorate((service) => ({
    create(uid, params) {
      preparePhotos(uid, params?.data);
      return service.create.call(this, uid, params);
    },
    update(uid, id, params) {
      preparePhotos(uid, params?.data);
      return service.update.call(this, uid, id, params);
    },
  }));
}

module.exports = { preparePhotos, installPhotoValidation };
