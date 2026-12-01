/**
 * Operator recovery when the owner is locked out of their own IP.
 * Usage: npm run clear-lockouts
 * Does not print environment values.
 */
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env") });

const mongoose = require("mongoose");
const LockoutState = require("../models/LockoutState");

function redact(message) {
  return String(message || "").replace(/\/\/([^/\s]+)@/g, "//***@");
}

async function main() {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set. Add it to server/.env and retry.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 });
    const result = await LockoutState.deleteMany({});
    console.log(`Cleared ${result.deletedCount} login lockout record(s).`);
    await mongoose.disconnect();
  } catch (err) {
    console.error("Could not clear lockouts:", redact(err.message));
    process.exit(1);
  }
}

main();
