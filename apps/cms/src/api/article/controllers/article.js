"use strict";

const { findPublicArticles } = require("../../../public-article-pagination");
const { coalescePublicRead } = require("../../../public-read-coalescing");
const { homepageFeed, previewFeed } = require("../../../homepage-video");
const { withMapAuthorFigure } = require("../../../story-map-projection");
const { findLiveItem } = require("../../../public-live-item");

const publicArticle = (article) => {
  if (!article) return article;
  const { homepagePlacement, editorNote, ...data } = article;
  return data;
};

const sanitizeQuery = (ctx) => {
  const query = { ...ctx.query };
  delete query.publicationState;

  if (typeof query.populate === "string") {
    query.populate = query.populate
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  if (!query.populate) {
    query.populate = ["authors", "cover"];
  }

  return query;
};

module.exports = {
  async publicFind(ctx) {
    const query = withMapAuthorFigure(sanitizeQuery(ctx));
    const feed = homepageFeed(query) || previewFeed(query);
    const { data, meta } = await coalescePublicRead("api::article.article", query, () => findPublicArticles(strapi.entityService, feed?.query || query));
    ctx.body = { data: data.map(item => publicArticle(feed ? feed.project(item) : item)), meta };
  },

  async publicFindOne(ctx) {
    const { id } = ctx.params;
    const query = sanitizeQuery(ctx);
    const data = await findLiveItem(strapi.entityService, "api::article.article", id, query);
    if (!data) return ctx.notFound();

    ctx.body = { data: publicArticle(data), meta: {} };
  },

  async trackView(ctx) {
    const articleId = Number(ctx.params.id);

    if (!Number.isInteger(articleId) || articleId <= 0) {
      return ctx.badRequest("Invalid article id");
    }

    // A visit is not an editorial change. Increment only a live row, atomically,
    // without invoking the Entity Service timestamp or publication lifecycle.
    const { tableName, attributes } = strapi.db.metadata.get("api::article.article");
    const views = attributes.viewCount.columnName;
    const data = await strapi.db.connection.transaction(async trx => {
      const found = await trx(tableName).where({ id: articleId }).whereNotNull(attributes.publishedAt.columnName)
        .update({ [views]: trx.raw("COALESCE(??, 0) + 1", [views]) });
      if (!found) return null;
      const row = await trx(tableName).where({ id: articleId }).first(views);
      return { id: articleId, viewCount: Number(row[views]) };
    });
    if (!data) return ctx.notFound("Article not found");
    ctx.body = { data, meta: {} };
  }
};
