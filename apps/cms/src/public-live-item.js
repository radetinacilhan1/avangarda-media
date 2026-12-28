"use strict";

// Strapi 4's findOne looks up by primary key even with publicationState:
// "live". Put the publication condition in the query itself so selecting
// only specific output fields cannot hide the value needed for this check.
async function findLiveItem(service, uid, rawId, { fields, populate, locale }) {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const [record] = await service.findMany(uid, {
    fields, populate, locale, publicationState: "live",
    filters: { id, publishedAt: { $notNull: true } },
    limit: 1,
  });
  return record || null;
}

module.exports = { findLiveItem };
