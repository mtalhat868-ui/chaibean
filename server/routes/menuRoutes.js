const express = require("express");
const { listPublicMenu } = require("../services/cafeData");

const router = express.Router();

// Public Menu Endpoint with HTTP caching headers
router.get("/", async (req, res) => {
  try {
    const menu = await listPublicMenu();
    res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=30");
    res.json(menu);
  } catch (err) {
    res.setHeader("Cache-Control", "no-store");
    const status = err.status || 503;
    res.status(status).json({ message: err.message || "Menu is temporarily unavailable. Please try again shortly." });
  }
});

module.exports = router;
