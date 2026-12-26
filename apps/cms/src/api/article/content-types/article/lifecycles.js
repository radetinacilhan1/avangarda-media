"use strict";

const { captureRevalidationContext, revalidateFrontend } = require("../../../../revalidate-frontend");
const UID = "api::article.article";
const { validateArticleDocuments } = require("../../../../article-documents");

module.exports = {
  beforeCreate: validateArticleDocuments,
  async beforeUpdate(event) {
    await validateArticleDocuments(event);
    return captureRevalidationContext(UID, event);
  },
  beforeDelete(event) {
    return captureRevalidationContext(UID, event);
  },
  afterCreate(event) {
    return revalidateFrontend(UID, "afterCreate", event);
  },
  afterUpdate(event) {
    return revalidateFrontend(UID, "afterUpdate", event);
  },
  afterUpdateMany(event) {
    if (!Object.hasOwn(event?.params?.data || {}, "publishedAt") || event?.result?.count === 0) return;
    return revalidateFrontend(UID, "afterUpdateMany", event);
  },
  afterDelete(event) {
    return revalidateFrontend(UID, "afterDelete", event);
  },
  afterDeleteMany(event) {
    if (event?.result?.count === 0) return;
    return revalidateFrontend(UID, "afterDeleteMany", event);
  },
};
