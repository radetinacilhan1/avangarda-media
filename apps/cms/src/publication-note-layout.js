"use strict";

const VERSION = "avangarda-publication-note-v1";
const languages = {
  "": "srpski", _en: "engleski", _tr: "turski", _fr: "francuski", _de: "nemački",
  _es: "španski", _el: "grčki", _ar: "arapski",
};

function editField(config, key, label, description = "") {
  const field = config.metadatas[key];
  return { ...field, edit: { ...field?.edit, label, description, visible: true, editable: true } };
}

function noteConfiguration(config) {
  const metadatas = {
    ...config.metadatas,
    isVisible: editField(config, "isVisible", "Prikaži javno", "Isključite za privremeno skrivanje ove beleške i ilustracije."),
    illustration: editField(config, "illustration", "Ilustracija (opciono)", "Izaberite jednu sliku iz biblioteke ili dodajte novu. Preporučujemo kvadratni format i alternativni tekst."),
  };
  const edit = [[{ name: "isVisible", size: 12 }]];
  for (const [suffix, lang] of Object.entries(languages)) {
    const lead = "lead" + suffix;
    const explanation = "explanation" + suffix;
    metadatas[lead] = editField(config, lead, "Uvod — " + lang,
      suffix ? "" : "Jedna ili dve kratke rečenice. Novi red razdvaja rečenice.");
    metadatas[explanation] = editField(config, explanation, "Objašnjenje — " + lang,
      suffix ? "" : "Zašto je ova priča važna čitaocima? Bez teksta se blok ne prikazuje.");
    edit.push([{ name: lead, size: 6 }, { name: explanation, size: 6 }]);
    if (!suffix) edit.push([{ name: "illustration", size: 12 }]);
  }
  return { settings: { ...config.settings, mainField: "lead" }, layouts: { ...config.layouts, edit }, metadatas };
}

function articleConfiguration(config) {
  const edit = config.layouts.edit.map(row => row.filter(field => field.name !== "publicationNote")).filter(row => row.length);
  const anchor = edit.findIndex(row => row.some(field => field.name === "content"));
  edit.splice(anchor < 0 ? edit.length : anchor + 1, 0, [{ name: "publicationNote", size: 12 }]);
  const metadatas = {
    ...config.metadatas,
    publicationNote: editField(config, "publicationNote", "Zašto ovo objavljujemo",
      "Javni tekst uz članak. Ako je članak glavna priča, beleška se prikazuje i na naslovnoj strani računara."),
    editorNote: editField(config, "editorNote", "Interna urednička napomena", "Samo za uredništvo. Ne objavljuje se na sajtu ni u javnom API-ju."),
  };
  return { settings: config.settings, options: config.options, layouts: { ...config.layouts, edit }, metadatas };
}

// The schema sync appends a new component at the bottom of existing forms.
// Move just that component once, preserving subsequent editorial customizations.
async function configurePublicationNote(app) {
  const store = app.store({ type: "plugin", name: "content_manager" });
  if (await store.get({ key: VERSION + "-complete" })) return;
  const manager = app.plugin("content-manager");
  const types = manager.service("content-types");
  const components = manager.service("components");
  const model = app.contentTypes["api::article.article"];
  const note = app.components["editorial.publication-note"];
  const previous = await types.findConfiguration(model);
  const component = await components.findConfiguration(note);
  if (!(await store.get({ key: VERSION + "-backup" }))) {
    await store.set({ key: VERSION + "-backup", value: { previous, component } });
  }
  await components.updateConfiguration(note, noteConfiguration(component));
  await types.updateConfiguration(model, articleConfiguration(previous));
  await store.set({ key: VERSION + "-complete", value: true });
}

module.exports = { configurePublicationNote, articleConfiguration, noteConfiguration };
