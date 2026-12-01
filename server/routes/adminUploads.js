const express = require("express");
const multer = require("multer");
const { cleanIp } = require("../middleware/requireAdmin");
const { recordEvent } = require("../services/auditLogger");
const {
  MAX_UPLOAD_BYTES,
  uploadImageBuffer,
  deleteUploadedImage,
} = require("../services/uploadService");

const router = express.Router();

const ALLOWED_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIMES.has((file.mimetype || "").toLowerCase())) {
      const err = new Error("Unsupported file type. Only JPEG, PNG, and WebP images are allowed.");
      err.status = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function handleSingleUpload(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Image file size must not exceed 2MB." });
    }
    return res.status(err.status || 400).json({ message: err.message || "Invalid image upload." });
  });
}

// POST /api/admin/uploads?folder=products|discounts|avatars
router.post("/", handleSingleUpload, async (req, res) => {
  if (!req.file || !req.file.buffer) {
    return res.status(400).json({ message: "Please select an image file to upload." });
  }

  const folder = req.query?.folder || req.body?.folder || "products";

  try {
    const result = await uploadImageBuffer(req.file.buffer, { folder });
    recordEvent({
      type: "MEDIA_UPLOADED",
      category: "menu",
      severity: "info",
      message: `Uploaded ${folder} image (${result.storage})`,
      ip: cleanIp(req),
      details: { folder, storage: result.storage },
    });
    return res.status(201).json(result);
  } catch (err) {
    return res.status(err.status || 400).json({
      message: err.message || "Failed to upload image.",
    });
  }
});

// DELETE /api/admin/uploads
router.delete("/", async (req, res) => {
  const { url, publicId } = req.body || {};
  if (!url && !publicId) {
    return res.status(400).json({ message: "Image URL or publicId is required." });
  }

  const deleted = await deleteUploadedImage({ url, publicId });
  return res.json({ success: true, deleted });
});

module.exports = router;
