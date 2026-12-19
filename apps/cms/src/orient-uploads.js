"use strict";

const { createReadStream } = require("node:fs");
const { join } = require("node:path");
const sharp = require("sharp");
const { file: { bytesToKbytes } } = require("@strapi/utils");

// The native optimizer may strip EXIF without applying it, or discard the
// oriented result if it is larger. All derivatives must see the same pixels.
function orientUploads(factory) {
  return (context) => {
    const service = factory(context);
    return {
      ...service,
      async optimize(file) {
        if (!file.filepath || !file.tmpWorkingDirectory) return service.optimize(file);
        const input = sharp(file.filepath);
        const { orientation, format, pages } = await input.metadata();
        if (!(orientation >= 2 && orientation <= 8) || pages > 1 || !["jpeg", "webp", "png", "tiff"].includes(format)) {
          return service.optimize(file);
        }
        const settings = await context.strapi.plugin("upload").service("upload").getSettings();
        const filepath = join(file.tmpWorkingDirectory, "oriented-" + file.hash);
        const info = await input.rotate().toFormat(format, { quality: settings.sizeOptimization ? 80 : 100 }).toFile(filepath);
        return {
          ...file, filepath, getStream: () => createReadStream(filepath),
          width: info.width, height: info.height, size: bytesToKbytes(info.size), sizeInBytes: info.size,
        };
      },
    };
  };
}

module.exports = { orientUploads };
