"use strict";
const assert = require("node:assert/strict");
const { GALLERY_UID, IMAGE_COMPONENT_UID, isArticlePhotoField, articleMediaIds, selectArticlePhoto, mediaId, imageLabel, galleryMediaIds, galleryLayout, focusGalleryField, galleryErrorEntries, galleryGeneralErrors } = require("../src/admin/gallery-workflow-utils");
const schema = require("../src/components/shared/article-image-credit.json");
const { CREDIT_FIELDS, CREDIT_INPUT, canEdit, copyCredits, rotate, rotationAt, localDateString, completeDate } = require("../src/admin/photo-editing");

const originalFile = { id: 42, name: "stolice-izborna-noć.jpg", alternativeText: "Originalni alt", caption: "Originalni opis" };
const row = { image: originalFile, caption: "Opis galerije", authorName: "Autor", internalName: "" };
assert.equal(imageLabel(row, 0), "01 · stolice-izborna-noć.jpg");
assert.equal(imageLabel({ ...row, internalName: "  Izborna noć  " }, 1), "02 · Izborna noć");
assert.equal(imageLabel({ image: null }, 2), "Fotografija 03 — izaberi sliku");
assert.equal(imageLabel({ image: { data: { id: 42, attributes: originalFile } } }, 3), "04 · stolice-izborna-noć.jpg");
assert.equal(mediaId({ data: { id: 42 } }), "42");
assert.deepEqual([...galleryMediaIds([row, { image: { id: "42" } }, { image: { id: 43, name: originalFile.name } }, { image: null }])], ["42", "43"]);
assert.deepEqual(originalFile, { id: 42, name: "stolice-izborna-noć.jpg", alternativeText: "Originalni alt", caption: "Originalni opis" });

// The component ID and upload ID are different tables; selecting an image must not reuse a row ID.
const savedArticle = { cover: originalFile, coverMeta: { id: 700, image: originalFile },
  bodyImages: [{ id: 99, image: originalFile, matchUrl: "/uploads/old.jpg", caption: "Zadržan potpis" }],
  imageCredits: [{ id: 50, image: {id: 43}, matchUrl: "/uploads/inline.jpg" }] };
const replacement = { id: 99, name: "nova.jpg" };
const updates = (name, value, allowed = true) => selectArticlePhoto(name, value, savedArticle, allowed).map(({target}) => [target.name,target.value]);
assert.deepEqual([...articleMediaIds(savedArticle)], ["42","43"]);
assert.deepEqual(updates("coverMeta.image", replacement), [["coverMeta.image",replacement],["cover",replacement]]);
assert.deepEqual(updates("coverMeta.image", replacement, false), [["coverMeta.image",replacement]]);
assert.deepEqual(updates("coverMeta.image", null), [["coverMeta.image",null]]);
assert.deepEqual(updates("bodyImages.0.image", replacement), [["bodyImages.0.image",replacement],["bodyImages.0.matchUrl",""]]);
assert.deepEqual(updates("bodyImages.0.image", null), [["bodyImages.0.image",null],["bodyImages.0.matchUrl",""]]);
assert.deepEqual(updates("imageCredits.0.image", replacement), [["imageCredits.0.image",replacement]]);
assert.equal(savedArticle.bodyImages[0].caption, "Zadržan potpis");
assert.equal(isArticlePhotoField("cover"), true);
assert.equal(isArticlePhotoField("bodyImages.0.image"), true);
assert.equal(isArticlePhotoField("cta.url"), false);

const component = { attributes: schema.attributes, settings: { mainField: "caption", customSetting: true }, layouts: { edit: [[{ name: "caption" }], [{ name: "adminLabel" }]], list: ["caption"] } };
const gallery = { contentType: { uid: GALLERY_UID }, components: { [IMAGE_COMPONENT_UID]: component } };
const before = JSON.stringify(gallery);
const transformed = galleryLayout({ layout: gallery, query: { plugins: true } });
assert.equal(transformed.layout.components[IMAGE_COMPONENT_UID].settings.mainField, "adminLabel");
assert.equal(transformed.layout.components[IMAGE_COMPONENT_UID].layouts.edit[0][0].name, "internalName");
assert.equal(transformed.layout.components[IMAGE_COMPONENT_UID].layouts.edit.flat().some(field => field.name === "adminLabel"), false);
assert.equal(JSON.stringify(gallery), before, "Gallery hook must not mutate the cached shared component layout");
const article = { layout: { ...gallery, contentType: { uid: "api::article.article" } }, query: {} };
assert.equal(galleryLayout(article).layout.components[IMAGE_COMPONENT_UID].settings.mainField, "adminLabel");
const other = { layout: { ...gallery, contentType: { uid: "api::other.other" } } };
assert.equal(galleryLayout(other).layout, other.layout, "Unrelated collection layout remains unchanged");

// The native query focus reloads form data. This adapter must only invoke the
// existing semantic accordion button and input, retaining all current values.
const unsaved = { title: "Nesnimljen naslov", images: [{ caption: "Nesnimljen opis" }] };
const snapshot = JSON.stringify(unsaved);
let open = false;
let focused = false;
let scrolled = false;
let notified;
const input = { focus() { focused = true; }, scrollIntoView() { scrolled = true; } };
const toggle = {
  getAttribute(name) { return name === "aria-controls" ? "accordion-content-images.0" : String(open); },
  click() { open = true; },
};
const documentStub = {
  querySelectorAll(selector) { assert.equal(selector, "[data-strapi-accordion-toggle]"); return [toggle]; },
  getElementById(id) { assert.equal(id, "images.0.caption"); return open ? input : null; },
};
assert.equal(focusGalleryField("images.0.caption", documentStub, callback => callback(), value => { notified = value; }), true);
assert(open && focused && scrolled && notified);
assert.equal(JSON.stringify(unsaved), snapshot, "Error navigation must retain unsaved content");
assert.equal(focusGalleryField("images.2.caption", { querySelectorAll: () => [] }), false);
notified = true;
assert.equal(focusGalleryField("title", { getElementById: () => null }, callback => callback(), value => { notified = value; }), true);
assert.equal(notified, false, "Missing focus targets must report a readable fallback");
assert.deepEqual(galleryErrorEntries({ title: { id: "required" }, images: [{ caption: "Prva greška", year: { message: "Druga greška" } }] }).map(([path]) => path), ["title", "images.0.caption", "images.0.year"]);
const serverError = "Server nije uspeo da sačuva galeriju. Nesnimljeni unosi su ostali u otvorenoj formi.";
const nativeSpreadError = { ...serverError };
assert.deepEqual(galleryErrorEntries(serverError), []);
assert.deepEqual(galleryErrorEntries(nativeSpreadError), [], "Native string-spread errors are not field errors");
assert.deepEqual(galleryGeneralErrors(nativeSpreadError), [serverError], "Native server error is rendered once, not once per character");
assert.deepEqual(galleryGeneralErrors(serverError), [serverError]);
assert.deepEqual(galleryGeneralErrors({ message: serverError }), [{ message: serverError }]);
assert.deepEqual(galleryGeneralErrors({ title: { id: "required" } }, new Set(["title"])), []);
assert.equal(schema.attributes.internalName.maxLength, 255);
assert.equal(schema.attributes.internalName.private, true);
assert.equal(schema.attributes.adminLabel.private, true);
assert.equal(schema.attributes.adminLabel.type, "text");
// Disclosure is structured per photograph. Confirm its storage is JSON, while
// all freeform caption and credit fields below still require unbounded text.
const registered = [];
require("../src/custom-fields").registerAvangardaCustomFields({ customFields: { register: field => registered.push(field) } });
assert.equal(schema.attributes.aiData.type, "customField");
assert.equal(schema.attributes.aiData.customField, "global::ai-disclosure");
assert.equal(registered.find(field => field.name === "ai-disclosure")?.type, "json");
for (const [name, attribute] of Object.entries(schema.attributes)) {
  if (name === "aiData") continue;
  if (["internalName", "image", "layout", "insertAfterParagraph", "creditType", "year", "photoDate", "rotation", "showCredit", "downloadable", "watermark"].includes(name)) continue;
  assert.equal(attribute.type, "text", `${name} must preserve long freeform values without varchar(255) failures`);
}

assert.equal(schema.attributes.year.type, "integer");
assert.equal(schema.attributes.rotation.type, "integer");
assert.equal(schema.attributes.photoDate.type, "string");
const photoFields = Object.entries(schema.attributes).filter(([name]) => name !== "photoDate")
  .map(([name, attribute]) => ({ name, fieldSchema: attribute, metadatas: { label: name } }));
const legacyLayout = {
  contentType: { uid: GALLERY_UID, layouts: { edit: [[{ name: "shareImage" }, { name: "shareImageRotation" }]] } },
  components: { [IMAGE_COMPONENT_UID]: { ...component, layouts: { edit: [photoFields] } } },
};
const edited = galleryLayout({ layout: legacyLayout }).layout;
const creditLayout = edited.components[IMAGE_COMPONENT_UID];
assert.equal(creditLayout.layouts.edit.flat().filter(field => field.name === "aiData").length, 1);
assert.equal(creditLayout.attributes.year.type, "integer", "Do not modify Strapi schema or validators");
assert.equal(edited.contentType.layouts.edit.flat().some((field) => field.name === "shareImageRotation"), false);
assert.equal(creditLayout.layouts.edit.flat().some((field) => field.name === "rotation"), false);
assert.deepEqual(creditLayout.layouts.edit.flat().filter((field) => field.fieldSchema.type === CREDIT_INPUT)
  .map((field) => field.name).sort(), Object.keys(CREDIT_FIELDS).sort(), "All nine controls also work on a saved layout without photoDate");
assert.equal(photoFields.find((field) => field.name === "year").fieldSchema.type, "integer");
assert.equal(canEdit(["images"], "images", "year"), true);
assert.equal(canEdit(["images.year"], "images", "year"), true);
assert.equal(canEdit(["images.year"], "images", "photoDate"), false);

const sameUpload = { id: 20, name: "isti.jpg" };
const record = { images: [{ image: sameUpload }, { image: sameUpload, rotation: 90 }] };
assert.deepEqual(rotationAt("images.0.image", record, ["images"]), { path: "images.0.rotation", writable: true, angle: 0 });
assert.deepEqual(rotationAt("images.1.image", record, ["images.image"]), { path: "images.1.rotation", writable: false, angle: 90 });
assert.deepEqual(rotationAt("cover", { coverMeta: null }, ["coverMeta.rotation"]), { path: "coverMeta.rotation", writable: true, angle: 0 });
assert.equal(rotationAt("coverMeta.image", { coverMeta: { rotation: 270 } }, ["coverMeta"]).angle, 270);
assert.equal(rotationAt("shareImage", { shareImageRotation: 180 }, ["shareImageRotation"]).angle, 180);
for (const group of ["imageCredits", "bodyImages"]) {
  assert.equal(rotationAt(`${group}.3.image`, {}, [group]).path, `${group}.3.rotation`);
}
assert.equal(rotate(0, -90), 270);
assert.equal(rotate(270, 90), 0);
assert.equal(rotate(90, -90), 0);
assert.equal(rotate(90, 90), 180);
assert.equal(rotate(180, 90), 270);

const allRows = Array.from({ length: 70 }, (_, index) => ({
  id: index + 500, image: sameUpload, internalName: `F${index}`, adminLabel: `Oznaka ${index}`,
  altText: `Alt ${index}`, altText_ar: `بديل ${index}`, caption: `Opis ${index}`, caption_en: `Photo ${index}`,
  layout: index % 2 ? "wide" : "inline", insertAfterParagraph: index, rotation: (index % 4) * 90,
  downloadable: index % 2 === 0, watermark: index % 3 === 0, authorName: index === 1 ? "Drugi autor" : "  ",
  showCredit: index === 1 ? true : null,
}));
Object.assign(allRows[0], {
  creditType: "agency", authorName: "Berina Škrijelj", sourceName: "Avangarda", sourceUrl: "https://avangarda.media",
  year: 2026, photoDate: "2026-10-25", license: "All rights reserved", copyrightNotice: "© 2026", showCredit: false,
});
const initial = JSON.stringify(allRows);
const fill = copyCredits(allRows, allRows[0], 0, ["authorName"], false);
assert.equal(fill.count, 68);
assert.equal(fill.rows[0], allRows[0]);
assert.equal(fill.rows[1], allRows[1]);
assert.deepEqual(fill.rows[2], { ...allRows[2], authorName: allRows[0].authorName });
const overwrite = copyCredits(fill.rows, fill.rows[0], 0, ["authorName"], true);
assert.equal(overwrite.count, 1);
assert.deepEqual(overwrite.rows[1], { ...allRows[1], authorName: allRows[0].authorName });
assert.equal(copyCredits(allRows, allRows[2], 2, ["authorName"], true).count, 0, "No mass deletion by copying blank values");
const toggles = copyCredits(allRows, allRows[0], 0, ["showCredit"], false);
assert.equal(toggles.count, 68);
assert.equal(toggles.rows[1].showCredit, true);
assert.equal(toggles.rows[2].showCredit, false);
const complete = copyCredits(allRows, allRows[0], 0, Object.keys(allRows[0]), true);
assert.equal(complete.count, 69);
const credits = Object.fromEntries(Object.keys(CREDIT_FIELDS).map((key) => [key, allRows[0][key]]));
for (const [index, updated] of complete.rows.entries()) {
  assert.deepEqual(updated, { ...allRows[index], ...credits }, `Only allowed credits change in row ${index}`);
  assert.equal(updated.image, sameUpload);
}
assert.equal(JSON.stringify(allRows), initial, "Previewing a plan must not modify current form values");
const dated = [{ year: 1998 }, { year: 2000, photoDate: "2000-05" }, {}, { year: 2026 }];
const month = { year: 2026, photoDate: "2026-10" };
assert.deepEqual(copyCredits(dated, month, -1, ["photoDate"], false).rows, [dated[0], dated[1], month, month]);
assert.deepEqual(copyCredits(dated, month, -1, ["photoDate"], true).rows, [month, month, month, month]);
assert.equal(copyCredits(dated, month, -1, ["year"], true).protectedDates, 1);
assert.deepEqual(copyCredits(dated, month, -1, ["year"], true).rows[1], dated[1]);
assert.equal(localDateString(new Date(2026, 9, 25)), "2026-10-25");
assert.equal(localDateString(null), null);
assert(completeDate("25.10.2026."));
assert(completeDate("29.02.2024"));
assert(completeDate("25.10.1825."));
for (const value of ["2026", "10.2026", "29.02.2025", "00.01.2026", "25.13.2026"]) assert(!completeDate(value));
console.log("Gallery admin checks passed: labels, media IDs, layouts, errors, focus, rotation, 70-photo bulk credits, date precision and permissions.");
