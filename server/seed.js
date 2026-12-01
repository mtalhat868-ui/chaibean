const mongoose = require("mongoose");
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });
if (!process.env.MONGO_URI) {
  require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });
}
const MenuItem = require("./models/MenuItem");
const defaultMenu = require("./data/defaultMenu");

async function seedDatabase() {
  try {
    if (!process.env.MONGO_URI) {
      console.error("Error: MONGO_URI is not configured in .env");
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    console.log("Connected to MongoDB for seeding...");

    const hasForceFlag = process.argv.includes("--force");
    const isProd = process.env.NODE_ENV === "production";

    if (isProd && !hasForceFlag) {
      console.error("Refusing to run seed script in production without explicit --force flag.");
      process.exit(1);
    }

    const count = await MenuItem.countDocuments();
    if (count > 0 && !hasForceFlag) {
      console.log(`Database already contains ${count} menu items. Seeding skipped to prevent data loss. Use --force to wipe and reseed.`);
      await mongoose.connection.close();
      process.exit(0);
    }

    if (count > 0 && hasForceFlag) {
      console.log(`--force specified: Clearing existing ${count} menu items...`);
      await MenuItem.deleteMany({});
    }

    const inserted = await MenuItem.insertMany(
      defaultMenu.map((item) => ({
        ...item,
        isAvailable: true,
      }))
    );

    console.log(`Successfully seeded ${inserted.length} artisan menu items into ChaiBean database!`);
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error("Seeding failed:", err.message);
    process.exit(1);
  }
}

seedDatabase();
