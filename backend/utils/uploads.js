const fs = require("fs");
const path = require("path");
const { randomUUID } = require("crypto");
const config = require("../config");
const { HttpError } = require("./validation");

/** Detects the real image type from the file signature (magic bytes). */
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/**
 * Validates an uploaded photo by its magic bytes and saves it with a random
 * filename (never the client-supplied name). Returns the public /uploads URL.
 */
async function saveUploadedImage(file) {
  if (!file || !file.buffer) {
    throw new HttpError(400, "Please select an image file to upload.");
  }

  const imageType = detectImageType(file.buffer);
  if (!imageType) {
    throw new HttpError(400, "Only valid JPEG, PNG or WebP images are allowed.");
  }

  const filename = `${randomUUID()}.${imageType.ext}`;
  await fs.promises.mkdir(config.uploadDir, { recursive: true });
  await fs.promises.writeFile(path.join(config.uploadDir, filename), file.buffer);
  return `/uploads/${filename}`;
}

module.exports = { detectImageType, saveUploadedImage };
