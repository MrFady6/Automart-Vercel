const multer = require("multer");

// Use memory storage in all environments.
// This avoids filesystem write errors on serverless runtimes (e.g. Vercel /var/task is read-only).
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image uploads are allowed."));
      return;
    }

    cb(null, true);
  },
});

module.exports = { upload };
