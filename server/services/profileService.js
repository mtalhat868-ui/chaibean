const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const mongoose = require("mongoose");
const AdminProfile = require("../models/AdminProfile");
const { isCloudinaryConfigured, uploadImageBuffer } = require("./uploadService");

const UPLOADS_DIR = path.resolve(__dirname, "../uploads");
const FALLBACK_FILE = path.resolve(__dirname, "../data/ownerProfile.json");

// Ensure uploads folder exists
if (!fs.existsSync(UPLOADS_DIR)) {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch (err) {
    console.warn("Could not create uploads directory:", err.message);
  }
}

const getAdminUsername = () => (process.env.ADMIN_USERNAME || "admin").trim();

const DEFAULT_PROFILE = {
  get username() {
    return getAdminUsername();
  },
  ownerName: "Cafe Owner",
  designation: "Owner & Master Roaster",
  email: "owner@chaibean.com",
  avatarUrl: "",
};

function readFallbackFile() {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      const raw = fs.readFileSync(FALLBACK_FILE, "utf8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn("Could not read fallback profile:", err.message);
  }
  return { ...DEFAULT_PROFILE };
}

function writeFallbackFile(data) {
  if (process.env.NODE_ENV === "production") return;
  try {
    const dir = path.dirname(FALLBACK_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2), "utf8");
  } catch (err) {
    console.warn("Could not write fallback profile:", err.message);
  }
}

let cachedProfile = readFallbackFile();

/**
 * Validates real binary image magic numbers / file signatures.
 * Strictly permits PNG, JPEG, and WebP only. Disallows SVG.
 */
function validateImageMagicBytes(buffer) {
  if (!buffer || buffer.length < 12) return null;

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
    return "jpeg";
  }

  // WebP: RIFF .... WEBP
  const riff = buffer.toString("ascii", 0, 4);
  const webp = buffer.toString("ascii", 8, 12);
  if (riff === "RIFF" && webp === "WEBP") {
    return "webp";
  }

  return null;
}

/**
 * Validates base64 avatar image, verifies binary signatures (PNG, JPEG, WebP only; no SVG),
 * enforces strict ~200 KB cap, and returns data URI for direct MongoDB AdminProfile persistence.
 */
async function processBase64AvatarToUrl(base64Data) {
  const matches = base64Data.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/);
  if (!matches) {
    throw new Error("Invalid image format. Allowed formats: PNG, JPEG, and WebP only. SVG is disallowed.");
  }

  const rawBase64 = matches[2];
  const buffer = Buffer.from(rawBase64, "base64");

  // Maximum file size: ~200 KB
  if (buffer.length > 200 * 1024) {
    throw new Error("Profile photo size exceeds 200KB limit. Please upload a smaller image.");
  }

  // Strict binary signature check
  const detectedExt = validateImageMagicBytes(buffer);
  if (!detectedExt) {
    throw new Error("Image signature mismatch. The file content does not match allowed PNG, JPEG, or WebP standards.");
  }

  if (isCloudinaryConfigured() || process.env.NODE_ENV === "production") {
    const uploaded = await uploadImageBuffer(buffer, { folder: "avatars" });
    return uploaded.url;
  }

  const mime = detectedExt === "jpeg" ? "image/jpeg" : `image/${detectedExt}`;
  return `data:${mime};base64,${rawBase64}`;
}

async function getProfile() {
  const defaultUser = getAdminUsername();
  if (mongoose.connection.readyState === 1) {
    try {
      let doc = await AdminProfile.findOne().sort({ createdAt: 1 });
      if (!doc) {
        doc = await AdminProfile.create({
          ...cachedProfile,
          username: defaultUser,
          ownerName: defaultUser,
        });
      }
      return {
        username: doc.username || defaultUser,
        ownerName: doc.ownerName || doc.username || DEFAULT_PROFILE.ownerName,
        designation: doc.designation || DEFAULT_PROFILE.designation,
        email: doc.email || DEFAULT_PROFILE.email,
        avatarUrl: doc.avatarUrl || "",
        updatedAt: doc.updatedAt,
      };
    } catch (err) {
      console.warn("MongoDB getProfile notice, using cache:", err.message);
    }
  }
  return { ...cachedProfile, username: cachedProfile.username || defaultUser };
}

async function updateProfile(updates = {}) {
  const current = await getProfile();
  const next = { ...current };

  if (typeof updates.ownerName === "string" && updates.ownerName.trim()) {
    next.ownerName = updates.ownerName.trim().slice(0, 60);
  }
  if (typeof updates.designation === "string" && updates.designation.trim()) {
    next.designation = updates.designation.trim().slice(0, 60);
  }
  if (typeof updates.email === "string" && updates.email.trim()) {
    next.email = updates.email.trim().slice(0, 80);
  }
  if (typeof updates.username === "string" && updates.username.trim()) {
    const cleanUser = updates.username.trim();
    if (/^[a-zA-Z0-9_-]{3,32}$/.test(cleanUser)) {
      next.username = cleanUser;
    }
  }

  // Handle avatar update (store URL in Cloudinary "avatars" folder; migrate legacy data-URI on save)
  if (typeof updates.avatarUrl === "string") {
    const raw = updates.avatarUrl.trim();
    if (!raw) {
      next.avatarUrl = "";
    } else if (raw.startsWith("data:image/")) {
      next.avatarUrl = await processBase64AvatarToUrl(raw);
    } else if (raw.startsWith("/uploads/") || raw.startsWith("/images/") || raw.startsWith("http://") || raw.startsWith("https://")) {
      next.avatarUrl = raw.slice(0, 500);
    } else {
      throw new Error("Invalid image source URL or format.");
    }
  } else if (
    typeof next.avatarUrl === "string" &&
    next.avatarUrl.startsWith("data:image/") &&
    isCloudinaryConfigured()
  ) {
    try {
      next.avatarUrl = await processBase64AvatarToUrl(next.avatarUrl);
    } catch {
      // Keep existing if migration fails
    }
  }

  next.updatedAt = new Date().toISOString();
  cachedProfile = { ...next };
  writeFallbackFile(cachedProfile);

  if (mongoose.connection.readyState === 1) {
    try {
      let doc = await AdminProfile.findOne().sort({ createdAt: 1 });
      if (doc) {
        doc.ownerName = next.ownerName;
        doc.designation = next.designation;
        doc.email = next.email;
        doc.avatarUrl = next.avatarUrl;
        if (next.username) doc.username = next.username;
        await doc.save();
      } else {
        await AdminProfile.create({
          username: next.username || getAdminUsername(),
          ownerName: next.ownerName,
          designation: next.designation,
          email: next.email,
          avatarUrl: next.avatarUrl,
        });
      }
    } catch (err) {
      console.warn("Could not persist profile to MongoDB:", err.message);
    }
  }

  return next;
}

module.exports = {
  getProfile,
  updateProfile,
  processBase64Avatar: processBase64AvatarToUrl,
  getAdminUsername,
};
