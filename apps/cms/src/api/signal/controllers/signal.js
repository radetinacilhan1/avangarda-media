"use strict";

const { languages, publicDisplay } = require("../../../number-display");
const { aiValue } = require("../../../reader-fields");
const uid = "api::signal.signal";

function publicSignal(record) {
  if (!record || !record.publishedAt || record.isActive === false) return null;
  const { numberDisplay, relatedAnalysis, aiData, ...rest } = record;
  const disclosure = aiValue(aiData);
  return {
    ...rest,
    ...(disclosure?.status === "yes" && { aiData: disclosure }),
    relatedAnalysis: relatedAnalysis?.publishedAt ? relatedAnalysis : null,
    ...(numberDisplay && { numberDisplay: publicDisplay(record) }),
  };
}

function options(query) {
  const translations = languages.filter(code => code !== "sr").flatMap(code => ["title_" + code, "subtitle_" + code]);
  const { filters, sort, start, limit } = query;
  return {
    publicationState: "live", sort, start, limit,
    filters: { ...filters, publishedAt: { $notNull: true }, isActive: true },
    populate: {
      topics: true,
      relatedAnalysis: {
        fields: ["title", "subtitle", ...translations, "slug", "section", "publishedAt"],
        populate: { authors: { fields: ["name", "slug"] }, cover: true },
      },
    },
  };
}

module.exports = {
  async publicFind(ctx) {
    const rows = await strapi.entityService.findMany(uid, options(ctx.query));
    ctx.body = { data: rows.map(publicSignal).filter(Boolean), meta: {} };
  },

  async publicFindOne(ctx) {
    const { id } = ctx.params;
    const data = publicSignal(await strapi.entityService.findOne(uid, id, options({})));
    if (!data) return ctx.notFound();

    ctx.body = { data, meta: {} };
  }
};

