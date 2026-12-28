"use strict";

const VERSION = "avangarda-numbers-and-replies-v1";

const fields = {
  "api::signal.signal": [
    ["numberDisplay", "Prikaz podatka", "Izbor važi samo za ovu objavu i izabrani jezik. Pre objave proverite vrednost i izvor."],
  ],
  "api::comment.comment": [
    ["reported", "Prijavljen", "Čitalac je zatražio proveru. Nakon pregleda uklonite oznaku ili promenite status komentara."],
    ["language", "Jezik razgovora", "Raniji komentari bez jezika su dostupni uz sve prevode.", false],
    ["parent", "Odgovor na komentar", "Veza se određuje prilikom slanja i kasnije se ne menja.", false],
  ],
};

async function configureNumberLayout(app) {
  const store = app.store({ type: "plugin", name: "content_manager" });
  if (await store.get({ key: VERSION + "-complete" })) return;
  const manager = app.plugin("content-manager").service("content-types");
  for (const [uid, additions] of Object.entries(fields)) {
    const model = app.contentTypes[uid];
    const config = await manager.findConfiguration(model);
    const backup = VERSION + "-" + model.collectionName + "-backup";
    if (!(await store.get({ key: backup }))) await store.set({ key: backup, value: config });
    const exclude = new Set(["wasReply", ...additions.map(([name]) => name)]);
    const edit = config.layouts.edit.map(row => row.filter(field => !exclude.has(field.name))).filter(row => row.length);
    const metadatas = { ...config.metadatas };
    for (const [name, label, description, editable = true] of additions) {
      const metadata = metadatas[name];
      metadatas[name] = {
        ...metadata,
        edit: { ...metadata?.edit, label, description, visible: true, editable },
        list: { ...metadata?.list, label },
      };
    }
    const list = [...config.layouts.list];
    if (uid === "api::signal.signal") {
      const anchor = edit.findIndex(row => row.some(field => field.name === "value"));
      edit.splice(anchor + 1, 0, [{ name: "numberDisplay", size: 12 }]);
    } else {
      edit.splice(1, 0, [{ name: "reported", size: 6 }, { name: "language", size: 6 }], [{ name: "parent", size: 12 }]);
      if (!list.includes("reported")) list.splice(2, 0, "reported");
    }
    await manager.updateConfiguration(model, {
      settings: config.settings, options: config.options, layouts: { ...config.layouts, edit, list }, metadatas,
    });
  }
  await store.set({ key: VERSION + "-complete", value: true });
}

module.exports = { configureNumberLayout };
