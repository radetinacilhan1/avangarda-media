"use strict";

const { revalidateFrontend } = require("../../../../revalidate-frontend");
const UID = "api::comment.comment";
const { validateCreate, validateUpdate, validateUpdateMany } = require("../../../../comment-threads");

module.exports = {
  beforeCreate: validateCreate,
  beforeUpdate: validateUpdate,
  beforeUpdateMany: validateUpdateMany,
  afterUpdateMany(event) { return revalidateFrontend(UID, "afterUpdateMany", event); },
  afterDeleteMany(event) { return revalidateFrontend(UID, "afterDeleteMany", event); },
  afterCreate(event) { return revalidateFrontend(UID, "afterCreate", event); },
  afterUpdate(event) { return revalidateFrontend(UID, "afterUpdate", event); },
  afterDelete(event) { return revalidateFrontend(UID, "afterDelete", event); },
};
