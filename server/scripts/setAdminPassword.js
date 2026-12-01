#!/usr/bin/env node
const path = require("path");
const readline = require("readline");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

// Load server environment variables
dotenv.config({ path: path.resolve(__dirname, "../.env") });

const AdminProfile = require("../models/AdminProfile");
const { setPasswordHash } = require("../services/passwordStore");

function promptHidden(query) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    if (!process.stdin.isTTY) {
      rl.question(query, (ans) => {
        rl.close();
        resolve(ans.trim());
      });
      return;
    }

    let password = "";
    process.stdout.write(query);

    const isRaw = process.stdin.isRaw;
    if (process.stdin.setRawMode) process.stdin.setRawMode(true);
    process.stdin.resume();

    function onData(chunk) {
      const str = chunk.toString("utf8");
      for (let i = 0; i < str.length; i++) {
        const char = str[i];
        if (char === "\n" || char === "\r" || char === "\u0004") {
          process.stdin.removeListener("data", onData);
          if (process.stdin.setRawMode) process.stdin.setRawMode(isRaw);
          rl.close();
          process.stdout.write("\n");
          return resolve(password);
        } else if (char === "\u0003") {
          // Ctrl+C
          process.stdout.write("\nOperation cancelled.\n");
          process.exit(1);
        } else if (char === "\u0008" || char === "\x7f") {
          // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write("\b \b");
          }
        } else {
          password += char;
          process.stdout.write("*");
        }
      }
    }

    process.stdin.on("data", onData);
  });
}

async function main() {
  console.log("\n===========================================");
  console.log("   ChaiBean Admin Password Recovery Utility");
  console.log("===========================================\n");

  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    console.error("Error: MONGO_URI is not set in server/.env");
    process.exit(1);
  }

  const username = (process.env.ADMIN_USERNAME || "admin").trim();
  console.log(`Setting password for admin account: "${username}"\n`);

  const pass1 = await promptHidden("Enter new admin password: ");
  if (!pass1 || pass1.length < 8 || pass1.length > 72) {
    console.error("Error: Password must be between 8 and 72 characters long.");
    process.exit(1);
  }

  const pass2 = await promptHidden("Confirm new admin password: ");
  if (pass1 !== pass2) {
    console.error("Error: Passwords do not match.");
    process.exit(1);
  }

  console.log("\nConnecting to MongoDB Atlas...");
  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
    console.log("Connected to MongoDB.");

    console.log("Generating secure bcrypt hash...");
    const hashed = await bcrypt.hash(pass1, 10);

    console.log("Updating admin profile in database...");
    await setPasswordHash(hashed);

    console.log(`\n✓ Success! Password for "${username}" has been securely updated in MongoDB.`);
    console.log("You may now log in to the admin dashboard with your new password.\n");
  } catch (err) {
    console.error("Failed to update admin password:", err.message);
    process.exit(1);
  } finally {
    if (mongoose.connection && mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Unexpected error:", err.message);
  process.exit(1);
});
