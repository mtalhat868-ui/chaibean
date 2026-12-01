const express = require("express");
const { getSalesAnalytics } = require("../services/cafeData");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const analytics = await getSalesAnalytics();
    res.json(analytics);
  } catch (err) {
    console.error("Sales analytics error:", err);
    res.status(500).json({ message: "Could not calculate sales analytics." });
  }
});

module.exports = router;
