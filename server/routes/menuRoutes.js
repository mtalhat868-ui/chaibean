const express = require("express");
const { listPublicMenu } = require("../services/cafeData");

const router = express.Router();

// Public Menu Endpoint with HTTP caching headers
router.get("/", async (req, res) => {
  try {
    const menu = await listPublicMenu();
    // Cache for 60 seconds on client, allow revalidation
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json(menu);
  } catch (err) {
    const defaultMenu = require("../data/defaultMenu");
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json(defaultMenu.map((item, idx) => ({ ...item, _id: `def-${idx + 1}`, isAvailable: true })));
  }
});

module.exports = router;
