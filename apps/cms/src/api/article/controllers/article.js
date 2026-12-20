"use strict";

const { findPublicArticles } = require("../../../public-article-pagination");
const { coalescePublicRead } = require("../../../public-read-coalescing");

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
    const query = sanitizeQuery(ctx);
    const { data, meta } = await coalescePublicRead("api::article.article", query, () => findPublicArticles(strapi.entityService, query));
    ctx.body = { data: data.map(publicArticle), meta };
  },

  async publicFindOne(ctx) {
    const { id } = ctx.params;
    const query = sanitizeQuery(ctx);
    const data = await strapi.entityService.findOne("api::article.article", id, {
      ...query,
      publicationState: "live"
    });

    ctx.body = { data: publicArticle(data), meta: {} };
  },

  async trackView(ctx) {
    const articleId = Number(ctx.params.id);

    if (!Number.isInteger(articleId) || articleId <= 0) {
      return ctx.badRequest("Invalid article id");
    }

    const article = await strapi.entityService.findOne("api::article.article", articleId, {
      fields: ["id", "publishedAt", "viewCount"],
      publicationState: "live"
    });

    if (!article || !article.publishedAt) {
      return ctx.notFound("Article not found");
    }

    const nextViewCount = (Number(article.viewCount) || 0) + 1;

    await strapi.entityService.update("api::article.article", articleId, {
      data: {
        viewCount: nextViewCount
      }
    });

    ctx.body = {
      data: {
        id: articleId,
        viewCount: nextViewCount
      },
      meta: {}
    };
  }
};
