"use strict";

const { revalidateFrontend } = require("../../../../revalidate-frontend");
const { errors } = require("@strapi/utils");
const { validatePublished } = require("../../../../number-display");
const UID = "api::signal.signal";

function validateRecord(record) {
  if (!record.publishedAt) return;
  try { validatePublished(record); }
  catch (error) { throw new errors.ValidationError(error.message); }
}

module.exports = {
  beforeCreate(event) { validateRecord(event.params.data); },
  beforeCreateMany(event) { event.params.data.forEach(validateRecord); },
  async beforeUpdate(event) {
    const previous = await strapi.db.query(UID).findOne({ where: event.params.where });
    validateRecord({ ...previous, ...event.params.data });
  },
  async beforeUpdateMany(event) {
    const rows = await strapi.db.query(UID).findMany({ where: event.params.where });
    for (const row of rows) validateRecord({ ...row, ...event.params.data });
  },
  afterUpdateMany(event) { return revalidateFrontend(UID, "afterUpdateMany", event); },
  afterDeleteMany(event) { return revalidateFrontend(UID, "afterDeleteMany", event); },
  afterCreate(event) { return revalidateFrontend(UID, "afterCreate", event); },
  afterUpdate(event) { return revalidateFrontend(UID, "afterUpdate", event); },
  afterDelete(event) { return revalidateFrontend(UID, "afterDelete", event); },
};
