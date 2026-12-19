"use strict";

// Real Strapi upload/Sharp pipeline. Only storage, settings and persistence are
// substituted, so the test never uses a CMS database or a network provider.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { buffer } = require("node:stream/consumers");
const sharp = require("sharp");
const createPlugin = require("@strapi/plugin-upload/strapi-server");
const extendPlugin = require("../src/extensions/upload/strapi-server");

const settings = { sizeOptimization: true, autoOrientation: false, responsiveDimensions: true };
function setup() {
  const plugin = createPlugin();
  const { services } = extendPlugin({ services: { ...plugin.services } });
  const mocks = {
    file: { getFolderPath: async () => "/" },
    provider: {
      async checkFileSize() {},
      async upload(file) {
        file.bytes = await buffer(file.getStream());
        assert.equal(file.bytes.length, file.sizeInBytes);
      },
    },
  };
  const strapi = {
    config: { get: (name, fallback) => name === "plugin.upload" ? { provider: "fixture" } : fallback },
    plugin: () => ({ service: name => mocks[name] }),
  };
  // Native v4 service helpers resolve this global, even when given a context.
  global.strapi = strapi;
  mocks["image-manipulation"] = services["image-manipulation"]({ strapi });
  mocks.upload = { ...services.upload({ strapi }), getSettings: async () => settings, add: async file => file };
  return mocks.upload;
}

// Top left, top right, bottom left, bottom right. Distinct corners catch
// mirrored orientations and wrong rotation direction even on a square image.
const corners = ["RGBW", "RGBW", "GRWB", "WBGR", "BWRG", "RBGW", "BRWG", "WGBR", "GWRB"];
async function checkPixels(file, expected, width, height) {
  const image = sharp(file.bytes);
  const metadata = await image.metadata();
  assert.deepEqual([file.width, file.height], [width, height], file.name);
  assert.deepEqual([metadata.width, metadata.height], [width, height], file.name);
  assert.ok(!metadata.orientation || metadata.orientation === 1, "No residual rotation on delivery");
  const pixels = await image.resize(4, 4, { fit: "fill", kernel: "nearest" }).removeAlpha().raw().toBuffer();
  const colors = [0, 3, 12, 15].map(i => {
    const [r, g, b] = pixels.subarray(i * 3, i * 3 + 3);
    if (Math.min(r, g, b) > 180) return "W";
    return r > 180 ? "R" : g > 180 ? "G" : b > 180 ? "B" : "?";
  }).join("");
  assert.equal(colors, expected, file.name);
}

async function verify(upload, folder, orientation, width, height, format = "jpeg") {
  const name = `orientation-${orientation}-${width}-${height}.${format}`;
  const filepath = path.join(folder, name);
  const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <rect width="100%" height="100%" fill="white"/><rect width="50%" height="50%" fill="red"/>
    <rect x="50%" width="50%" height="50%" fill="lime"/><rect y="50%" width="50%" height="50%" fill="blue"/>
  </svg>`;
  const source = sharp(Buffer.from(svg)).toFormat(format, { quality: 100 });
  if (orientation) source.withMetadata({ orientation });
  const bytes = await source.toBuffer();
  assert.equal((await sharp(bytes).metadata()).orientation, orientation || undefined);
  await fs.writeFile(filepath, bytes);
  const [image] = await upload.upload({
    data: { fileInfo: { alternativeText: "Alt", caption: "Caption" } },
    files: { name, path: filepath, type: "image/" + format, size: bytes.length },
  });
  assert.ok(bytes.equals(await fs.readFile(filepath)), "Original file unchanged");
  assert.deepEqual([image.name, image.alternativeText, image.caption], [name, "Alt", "Caption"]);
  if (orientation >= 5) [width, height] = [height, width];
  await checkPixels(image, corners[orientation], width, height);
  for (const [key, w, h] of [["thumbnail", 245, 156], ["small", 500, 500], ["medium", 750, 750], ["large", 1000, 1000]]) {
    const scale = Math.min(w / width, h / height);
    await checkPixels(image.formats[key], corners[orientation], Math.round(width * scale), Math.round(height * scale));
  }
}

(async () => {
  sharp.cache(false); // Release temporary input handles on Windows.
  const folder = await fs.mkdtemp(path.join(os.tmpdir(), "avangarda-photo-"));
  try {
    const upload = setup();
    for (let exif = 1; exif <= 8; exif++) await verify(upload, folder, exif, 1200, 800);
    for (const [w, h] of [[1200, 800], [800, 1200], [1200, 1200]]) await verify(upload, folder, 0, w, h);
    settings.autoOrientation = true;
    settings.sizeOptimization = false;
    await verify(upload, folder, 6, 1200, 1200);
    await verify(upload, folder, 8, 1200, 800, "webp");
    await verify(upload, folder, 6, 1200, 800, "tiff");
    console.log("Photo orientation passed: 14 uploads, EXIF 1–8, untagged landscape/portrait/square, original preservation, thumbnails and 3 responsive sizes.");
  } finally {
    delete global.strapi;
    await fs.rm(folder, { recursive: true, force: true, maxRetries: 3 });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
