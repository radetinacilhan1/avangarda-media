"use strict";

const { captureRevalidationContext, revalidateFrontend } = require("../../../../revalidate-frontend");
const UID = "api::article.article";
const { validateArticleDocuments } = require("../../../../article-documents");

module.exports = {
  beforeCreate: validateArticleDocuments,
  async beforeUpdate(event) {
    await validateArticleDocuments(event);
    // Legacy updatedAt also recorded reader visits. Do not infer publication
    // history from it, or treat moderation/ranking changes as text edits.
    const data = event.params?.data;
    if (data) {
      delete data.editorialUpdatedAt;
      if (Object.keys(data).some(key => /^(?:title|subtitle|content|focus)(?:_(?:en|tr|de|fr|es|el|ar))?$/.test(key))) {
        data.editorialUpdatedAt = new Date().toISOString();
      }
    }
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
