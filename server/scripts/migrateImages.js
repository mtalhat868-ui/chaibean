require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { v2: cloudinary } = require("cloudinary");
const MenuItem = require("../models/MenuItem");
const DEFAULT_MENU_ITEMS = require("../data/defaultMenu");

const CLOUDINARY_CLOUD_NAME = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const CLOUDINARY_API_KEY = (process.env.CLOUDINARY_API_KEY || "").trim();
const CLOUDINARY_API_SECRET = (process.env.CLOUDINARY_API_SECRET || "").trim();

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.error("Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in environment.");
  process.exit(1);
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

function slugify(name) {
  return String(name || "item")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function migrate() {
  if (process.env.MONGO_URI) {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB.");
  } else {
    console.warn("MONGO_URI not set; only uploading to Cloudinary and printing defaultMenu URLs.");
  }

  const updatedDefaults = [];

  for (const item of DEFAULT_MENU_ITEMS) {
    if (item.image && item.image.includes("res.cloudinary.com")) {
      updatedDefaults.push(item);
      continue;
    }

    const publicId = `menu-${slugify(item.name)}`;
    console.log(`Uploading "${item.name}" to Cloudinary...`);
    const result = await cloudinary.uploader.upload(item.image, {
      folder: "chaibean/menu",
      public_id: publicId,
      overwrite: true,
      resource_type: "image",
    });

    const secureUrl = result.secure_url;
    updatedDefaults.push({ ...item, image: secureUrl });

    if (mongoose.connection.readyState === 1) {
      await MenuItem.updateMany(
        { name: item.name },
        { $set: { image: secureUrl } }
      );
      console.log(`  Updated MenuItem "${item.name}" -> ${secureUrl}`);
    }
  }

  if (process.argv.includes("--write")) {
    const outPath = path.resolve(__dirname, "../data/defaultMenu.js");
    const content = `// House menu used when the database is empty or offline.\nconst DEFAULT_MENU_ITEMS = ${JSON.stringify(
      updatedDefaults,
      null,
      2
    )};\n\nmodule.exports = DEFAULT_MENU_ITEMS;\n`;
    fs.writeFileSync(outPath, content, "utf8");
    console.log("Updated server/data/defaultMenu.js with Cloudinary URLs.");
  } else {
    console.log("Dry write complete. Pass --write to overwrite server/data/defaultMenu.js.");
  }

  if (mongoose.connection.readyState === 1) {
    await mongoose.disconnect();
  }
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
