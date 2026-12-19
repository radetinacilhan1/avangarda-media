"use strict";

const { extendUploadService } = require("../../upload-file-hash");
const { orientUploads } = require("../../orient-uploads");

module.exports = (plugin) => {
  plugin.services.upload = extendUploadService(plugin.services.upload);
  plugin.services["image-manipulation"] = orientUploads(plugin.services["image-manipulation"]);
  return plugin;
};
