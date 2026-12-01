const express = require("express");
const { getCustomersData } = require("../services/cafeData");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const customersData = await getCustomersData();
    res.json(customersData);
  } catch (err) {
    console.error("Customers fetch error:", err);
    res.status(500).json({ message: "Could not load customer records." });
  }
});

module.exports = router;
