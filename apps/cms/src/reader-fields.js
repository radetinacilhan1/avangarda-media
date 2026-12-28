"use strict";
const LANGS = ["sr", "en", "tr", "fr", "de", "es", "el", "ar"];
const PURPOSES = ["editing","proofreading","translation","transcription","summary","analysis","alt","photo","illustration","audioVideo","other"];
const fields = {
  "ai-disclosure": "json",
  "editorial-emphasis": "json",
  "initial-style": "string",
};
const AI = ["aiData", "Kako je korišćen AI", "Prikazuje se samo kada potvrdite upotrebu i odaberete namene."];
const layout = {
  "api::article.article": ["content",
    ["videoEmbedUrl", "Naslovni YouTube video", "Za izbor jednog od više snimaka nalepi URL. Ako je prazno prikazuje se prvi snimak iz teksta."],
    ["hideHomepageVideo", "Sakrij video na naslovnoj", "Prikaži samo fotografiju u gornjoj i donjoj Prvoj liniji. Snimak ostaje u članku."],
    ["initialStyle", "Žuti inicijal"], ["commentsClosed", "Zatvori komentare", "Spreči nove komentare i odgovore."], AI],
  "api::gallery.gallery": ["description", AI],
  "api::editorial-signal.editorial-signal": ["text_ar", ["emphasis", "Naglasci u tekstu"], AI],
  "api::signal.signal": ["sourceUrl", AI],
  "shared.article-image-credit": ["copyrightNotice", AI],
};

function registerReaderFields(app) {
  for (const [name,type] of Object.entries(fields)) {
    app.customFields.register({ name, type, inputSize: {default:12, isResizable:false} });
  }
}

function cleanNote(value) {
  return typeof value === "string" ? value.trim().slice(0, 600) : "";
}

// Store only the choice on reversal, including when submitted by a non-admin client.
function aiValue(value) {
  if (!value || typeof value !== "object" || !["yes","no","unknown"].includes(value.status)) return null;
  if (value.status !== "yes") return {status:value.status};
  const purposes = PURPOSES.filter(p=> Array.isArray(value.purposes) && value.purposes.includes(p));
  const notes = Object.fromEntries(LANGS.filter(lang => cleanNote(value.notes?.[lang])).map(lang=>[lang,cleanNote(value.notes[lang])]));
  if (!purposes.length || (purposes.includes("other") && !Object.keys(notes).length)) return null;
  return {status:"yes",purposes,notes};
}

function publicEmphasis(value, record) {
  const clean = {};
  for (const lang of LANGS) {
    const {text, ranges} = value?.[lang] || {};
    if (typeof text !== "string" || text !== record[lang==="sr" ? "text" : "text_"+lang] || !Array.isArray(ranges)) continue;
    let previous = 0;
    const safe = [];
    for (const range of ranges) {
      const {start,end,kind} = range || {};
      if (!Number.isInteger(start) || !Number.isInteger(end) || start < previous || end <= start ||
          end > text.length || !["line","yellow","both"].includes(kind)) continue;
      safe.push({start,end,kind});
      previous = end;
    }
    if (safe.length) clean[lang] = {text,ranges:safe};
  }
  return clean;
}

function validateData(event) {
  const data = event.params?.data;
  if (!data) return;
  const reject = (message) => { throw new (require("@strapi/utils").errors.ValidationError)(message); };
  if (data.initialStyle != null && !["first","sections","off"].includes(data.initialStyle)) reject("Nepoznat izbor inicijala.");
  if (data.aiData != null) {
    const clean = aiValue(data.aiData);
    if (!clean) reject("Potvrdite namenu upotrebe AI. Za opciju „Drugo“ navedite objašnjenje.");
    data.aiData = clean;
  }
  if (data.emphasis != null && (typeof data.emphasis !== "object" || Array.isArray(data.emphasis))) {
    reject("Proverite oznake u uredničkom signalu.");
  }
}

function readerConfiguration(config, model, [anchor,...options]) {
  const entries = options.filter(([name])=>model.attributes[name]);
  const meta = {...config.metadatas};
  for (const [name,label,description=""] of entries) {
    meta[name] = {...meta[name], edit:{...meta[name]?.edit, label, description, visible:true, editable:true}};
  }
  const edit = config.layouts.edit.map(row=>row.filter(field=>!entries.some(([name])=>field.name===name))).filter(row=>row.length);
  const after = edit.findIndex(row=>row.some(f=>f.name===anchor));
  edit.splice(after < 0 ? edit.length : after+1,0,...entries.map(([name])=>[{name,size:12}]));
  return {settings:config.settings,...(config.options ? {options:config.options}:{}),layouts:{...config.layouts,edit},metadatas:meta};
}

async function configureReaderFields(app) {
  const store = app.store({type:"plugin",name:"content_manager"});
  const version = "avangarda-reader-v1";
  if (await store.get({key:version+"-complete"})) return;
  for (const [uid,options] of Object.entries(layout)) {
    const model = app.contentTypes[uid] || app.components[uid];
    if (!model?.attributes.aiData) continue;
    const manager = app.plugin("content-manager").service(app.components[uid] ? "components" : "content-types");
    const previous = await manager.findConfiguration(model);
    const key = version+"-backup-"+uid;
    if (!(await store.get({key}))) await store.set({key,value:previous});
    await manager.updateConfiguration(model,readerConfiguration(previous,model,options));
  }
  await store.set({key:version+"-complete",value:true});
}

function installReaderValidation(app) {
  app.db.lifecycles.subscribe({models:Object.keys(layout),beforeCreate:validateData,beforeUpdate:validateData,beforeUpdateMany:validateData});
}
module.exports = {registerReaderFields,configureReaderFields,installReaderValidation,aiValue,publicEmphasis,validateData,readerConfiguration};
