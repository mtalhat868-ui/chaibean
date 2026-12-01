const express = require("express");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const {
  listDiscounts,
  createDiscount,
  revokeDiscount,
} = require("../services/cafeData");

const router = express.Router();

// List all discounts (active and historical)
router.get("/", async (req, res) => {
  try {
    const discounts = await listDiscounts();
    res.json({ discounts });
  } catch (err) {
    console.error("Discounts load error:", err);
    res.status(500).json({ message: "Could not load discounts." });
  }
});

// Apply a new discount
router.post("/", async (req, res) => {
  const { menuItemId, discountPercentage, startDate, endDate, note, image } = req.body || {};

  if (!menuItemId || !discountPercentage || !startDate || !endDate) {
    return res.status(400).json({
      message: "Please provide product, discount percentage, start date, and expiry date.",
    });
  }

  const createdBy = req.admin?.sub || req.admin?.role || "Owner";

  try {
    const discount = await createDiscount({
      menuItemId,
      discountPercentage,
      startDate,
      endDate,
      note,
      image,
      createdBy,
    });

    recordEvent({
      type: "DISCOUNT_APPLIED",
      category: "menu",
      severity: "success",
      message: `Applied ${discount.discountPercentage}% discount to "${discount.productName}" (Rs ${discount.originalPrice} → Rs ${discount.discountedPrice})`,
      ip: cleanIp(req),
      details: {
        productName: discount.productName,
        discountPercentage: discount.discountPercentage,
        discountedPrice: discount.discountedPrice,
        endDate: discount.endDate,
      },
    });

    res.status(201).json(discount);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not apply discount." });
  }
});

// Revoke a discount
router.delete("/:id", async (req, res) => {
  try {
    const revoked = await revokeDiscount(req.params.id);

    recordEvent({
      type: "DISCOUNT_REVOKED",
      category: "menu",
      severity: "info",
      message: `Revoked discount on "${revoked.productName}"`,
      ip: cleanIp(req),
      details: { discountId: req.params.id, productName: revoked.productName },
    });

    res.json(revoked);
  } catch (err) {
    res.status(err.status || 400).json({ message: err.message || "Could not revoke discount." });
  }
});

module.exports = router;
