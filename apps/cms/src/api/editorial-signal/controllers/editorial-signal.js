"use strict";

module.exports = {
  async publicFind(ctx) {
    const data = await strapi.entityService.findMany("api::editorial-signal.editorial-signal", {
      populate: {
        linkedArticle: {
          fields: ["slug", "title", "publishedAt"],
          filters: { publishedAt: { $notNull: true } }
        }
      }
    });

    ctx.body = {
      data: data ? { ...data, linkedArticle: data.linkedArticle?.publishedAt ? data.linkedArticle : null } : null,
      meta: {}
    };
  }
};
