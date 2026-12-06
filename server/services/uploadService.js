const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { v2: cloudinary } = require("cloudinary");

const UPLOADS_DIR = path.resolve(__dirname, "../uploads");
const ALLOWED_FOLDERS = new Set(["products", "discounts", "avatars"]);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2MB

function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  if (!isCloudinaryConfigured()) return false;
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
  return true;
}

/**
 * Verifies image magic bytes to prevent spoofed MIME types or script uploads (e.g. SVG/HTML).
 * Returns canonical extension ("png" | "jpg" | "webp") or null if invalid.
 */
function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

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
    return "png";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

function normalizeFolder(folder) {
  const clean = typeof folder === "string" ? folder.trim().toLowerCase() : "";
  return ALLOWED_FOLDERS.has(clean) ? clean : "products";
}

function ensureLocalUploadsDir() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

async function uploadImageBuffer(buffer, { folder = "products" } = {}) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error("No image data received.");
    err.status = 400;
    throw err;
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    const err = new Error("Image file size must not exceed 2MB.");
    err.status = 400;
    throw err;
  }

  const ext = detectImageType(buffer);
  if (!ext) {
    const err = new Error("Invalid image file. Only genuine PNG, JPEG, and WebP images are permitted.");
    err.status = 400;
    throw err;
  }

  const safeFolder = normalizeFolder(folder);
  const randomName = crypto.randomBytes(16).toString("hex");

  if (configureCloudinary()) {
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: `chaibean/${safeFolder}`,
          public_id: randomName,
          resource_type: "image",
          overwrite: false,
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            const detail = error?.message || "Unexpected Cloudinary response";
            console.error("Cloudinary upload error:", detail);
            const upErr = new Error(
              `Cloudinary image upload failed (${detail}). Verify Cloudinary credentials or try again.`
            );
            upErr.status = 502;
            return reject(upErr);
          }
          return resolve({
            url: result.secure_url,
            publicId: result.public_id,
            storage: "cloudinary",
          });
        }
      );
      stream.end(buffer);
    });
  }

  // Disable local disk fallback in production unless explicitly overridden for dev
  if (process.env.NODE_ENV === "production" && process.env.ALLOW_LOCAL_UPLOADS !== "true") {
    const err = new Error("Cloud image storage (Cloudinary) is required in production.");
    err.status = 503;
    throw err;
  }

  // Local disk fallback for development & automated tests
  ensureLocalUploadsDir();
  const filename = `${safeFolder}_${randomName}.${ext}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(targetPath, buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    storage: "local",
  };
}

async function deleteUploadedImage({ url = "", publicId = "" } = {}) {
  const targetUrl = typeof url === "string" ? url.trim() : "";
  const targetPublicId = typeof publicId === "string" ? publicId.trim() : "";

  if (targetUrl.startsWith("/uploads/")) {
    const safeName = path.basename(targetUrl);
    if (safeName && /^[a-z0-9_.-]+\.(png|jpg|webp)$/i.test(safeName)) {
      const fullPath = path.join(UPLOADS_DIR, safeName);
      if (fullPath.startsWith(UPLOADS_DIR) && fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath).catch(() => {});
        return true;
      }
    }
    return false;
  }

  if (configureCloudinary() && targetPublicId) {
    try {
      await cloudinary.uploader.destroy(targetPublicId, { resource_type: "image" });
      return true;
    } catch {
      return false;
    }
  }

  return false;
}

module.exports = {
  MAX_UPLOAD_BYTES,
  detectImageType,
  isCloudinaryConfigured,
  uploadImageBuffer,
  deleteUploadedImage,
};
