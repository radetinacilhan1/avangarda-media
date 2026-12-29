"use strict";

// Only map cards request coordinates, author marker styles and portraits
// together. Keep the REST selection compatible with pre-figure CMS instances.
function isStoryMapSelection(query) {
  const { authors, locations } = query.populate || {};
  return Array.isArray(locations?.fields) && locations.fields.includes("latitude") && locations.fields.includes("longitude")
    && Array.isArray(authors?.fields) && authors.fields.includes("mapColor") && authors.fields.includes("mapEffect")
    && Boolean(authors.populate?.photo);
}

function withMapAuthorFigure(query) {
  if (!isStoryMapSelection(query)) return query;
  const { authors } = query.populate;
  if (authors.fields.includes("mapFigure")) return query;
  return {
    ...query,
    populate: { ...query.populate, authors: { ...authors, fields: [...authors.fields, "mapFigure"] } },
  };
}

module.exports = { isStoryMapSelection, withMapAuthorFigure };
