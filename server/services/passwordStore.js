const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const AdminProfile = require("../models/AdminProfile");

function getAdminUsername() {
  return (process.env.ADMIN_USERNAME || "admin").trim();
}

/**
 * Validates whether a given string is a valid bcrypt password hash.
 */
function isBcryptHash(h) {
  if (typeof h !== "string") return false;
  return h.startsWith("$2") && h.length >= 59 && /^\$2[abxy]?\$\d{2}\$[./A-Za-z0-9]+$/.test(h);
}

/**
 * Escapes regex characters to prevent ReDoS / injection in queries.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Retrieves the admin password hash.
 * 1. Checks MongoDB AdminProfile document (using .select("+passwordHash")).
 * 2. If valid bcrypt hash exists in DB, returns it.
 * 3. Falls back to process.env.ADMIN_PASSWORD_HASH if valid bcrypt hash.
 * 4. Otherwise returns null.
 */
async function getPasswordHash(targetUsername = null) {
  if (mongoose.connection && mongoose.connection.readyState === 1) {
    try {
      const query = targetUsername
        ? { username: { $regex: new RegExp("^" + escapeRegex(targetUsername.trim()) + "$", "i") } }
        : {};
      const doc = await AdminProfile.findOne(query).sort({ createdAt: 1 }).select("+passwordHash +username");
      if (doc && doc.passwordHash && isBcryptHash(doc.passwordHash)) {
        return doc.passwordHash;
      }
    } catch (err) {
      console.warn("MongoDB password lookup warning, falling back to environment:", err.message);
    }
  }

  const envHash = process.env.ADMIN_PASSWORD_HASH;
  if (envHash && isBcryptHash(envHash)) {
    return envHash;
  }

  return null;
}

/**
 * Validates credentials against MongoDB AdminProfile, falling back to environment configuration.
 * Returns { valid: boolean, profile: object|null }
 */
async function authenticateAdminCredentials(inputUsername, inputPassword) {
  if (typeof inputUsername !== "string" || typeof inputPassword !== "string") {
    return { valid: false, profile: null };
  }

  const cleanUser = inputUsername.trim();
  if (!cleanUser || !inputPassword) {
    return { valid: false, profile: null };
  }

  // 1. Check MongoDB AdminProfile first (authoritative database authentication)
  if (mongoose.connection && mongoose.connection.readyState === 1) {
    try {
      const existingDbAdmin = await AdminProfile.findOne({
        passwordHash: { $exists: true, $ne: "" },
      })
        .sort({ createdAt: 1 })
        .select("+passwordHash");

      if (existingDbAdmin && isBcryptHash(existingDbAdmin.passwordHash)) {
        const userLower = cleanUser.toLowerCase();
        const matchesIdentifier =
          (existingDbAdmin.username && existingDbAdmin.username.toLowerCase() === userLower) ||
          (existingDbAdmin.email && existingDbAdmin.email.toLowerCase() === userLower);

        if (!matchesIdentifier) {
          return { valid: false, profile: null };
        }

        const matches = await bcrypt.compare(inputPassword, existingDbAdmin.passwordHash);
        if (matches) {
          return {
            valid: true,
            profile: {
              username: existingDbAdmin.username,
              ownerName: existingDbAdmin.ownerName,
              designation: existingDbAdmin.designation,
              email: existingDbAdmin.email,
              avatarUrl: existingDbAdmin.avatarUrl,
            },
          };
        }
        return { valid: false, profile: null };
      }
    } catch (err) {
      console.warn("Database authentication check error:", err.message);
    }
  }

  // 2. One-time bootstrap fallback to process.env credentials ONLY when no DB passwordHash exists
  const envUser = getAdminUsername();
  const envHash = process.env.ADMIN_PASSWORD_HASH;

  const isUserMatch =
    cleanUser.toLowerCase() === envUser.toLowerCase() ||
    cleanUser.toLowerCase() === `${envUser.toLowerCase()}@chaibean.com`;

  if (isUserMatch && envHash && isBcryptHash(envHash)) {
    const matches = await bcrypt.compare(inputPassword, envHash);
    if (matches) {
      // Persist initial admin account into MongoDB on first bootstrap login if DB is connected
      if (mongoose.connection && mongoose.connection.readyState === 1) {
        try {
          await setPasswordHash(envHash, envUser);
        } catch {
          // Non-fatal during bootstrap
        }
      }
      return {
        valid: true,
        profile: {
          username: envUser,
          ownerName: envUser,
          designation: "Owner & Master Roaster",
          email: `${envUser.toLowerCase()}@chaibean.com`,
          avatarUrl: "",
        },
      };
    }
  }

  return { valid: false, profile: null };
}

/**
 * Persists new admin password hash into MongoDB AdminProfile.
 * Rejects invalid format or if database is not connected.
 */
async function setPasswordHash(hash, targetUsername = null) {
  if (!isBcryptHash(hash)) {
    throw new Error("Invalid password hash format. Must be a valid bcrypt hash starting with $2.");
  }

  if (!mongoose.connection || mongoose.connection.readyState !== 1) {
    throw new Error("Database is not connected. Admin password cannot be saved without an active MongoDB connection.");
  }

  const username = targetUsername || getAdminUsername();
  const now = new Date();

  // Find existing profile or upsert
  let profile = await AdminProfile.findOne().sort({ createdAt: 1 });
  if (profile) {
    profile.passwordHash = hash;
    profile.passwordChangedAt = now;
    if (targetUsername) {
      profile.username = targetUsername.trim();
    }
    await profile.save();
  } else {
    profile = await AdminProfile.create({
      username,
      ownerName: "Cafe Owner",
      designation: "Owner & Master Roaster",
      email: `${username.toLowerCase()}@chaibean.com`,
      passwordHash: hash,
      passwordChangedAt: now,
    });
  }

  return true;
}

/**
 * Updates the admin username in the MongoDB AdminProfile.
 */
async function setAdminUsername(newUsername) {
  if (typeof newUsername !== "string" || !newUsername.trim()) {
    throw new Error("New username is required.");
  }

  const clean = newUsername.trim();
  if (clean.length < 3 || clean.length > 32) {
    throw new Error("Username must be between 3 and 32 characters.");
  }

  if (!/^[a-zA-Z0-9_-]+$/.test(clean)) {
    throw new Error("Username may only contain letters, numbers, underscores, and hyphens.");
  }

  if (!mongoose.connection || mongoose.connection.readyState !== 1) {
    throw new Error("Database connection required to update username.");
  }

  let profile = await AdminProfile.findOne().sort({ createdAt: 1 });
  if (profile) {
    profile.username = clean;
    await profile.save();
  } else {
    profile = await AdminProfile.create({
      username: clean,
      ownerName: clean,
      designation: "Owner & Master Roaster",
      email: `${clean.toLowerCase()}@chaibean.com`,
    });
  }

  return profile.username;
}

module.exports = {
  isBcryptHash,
  getPasswordHash,
  setPasswordHash,
  setAdminUsername,
  authenticateAdminCredentials,
  getAdminUsername,
};
