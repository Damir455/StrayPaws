const multer = require("multer");
const config = require("../config");
const { HttpError } = require("../utils/validation");

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Files are buffered in memory, validated by magic bytes (utils/uploads.js)
// and saved with a random filename by the controller handling the form.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.maxUploadBytes,
    files: 1,
    fields: 30,
  },
  fileFilter(req, file, callback) {
    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      callback(
        new HttpError(
          400,
          "Only image files are allowed (JPEG, PNG or WebP)."
        )
      );
      return;
    }
    callback(null, true);
  },
});

module.exports = { upload };
