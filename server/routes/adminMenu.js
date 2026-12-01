const express = require("express");
const { parseMenuItem } = require("../utils/sanitize");
const { recordEvent } = require("../services/auditLogger");
const { cleanIp } = require("../middleware/requireAdmin");
const {
  listAdminMenu,
  createMenuItem,
  updateMenuItem,
  toggleProductAvailability,
  deleteMenuItem,
} = require("../services/cafeData");

const router = express.Router();

function sendFailure(res, err, fallbackMessage) {
  console.error("Admin menu error:", err);
  const status = err.status || 500;
  const message = status >= 500 && status !== 503 ? fallbackMessage : err.message;
  res.status(status).json({ message: message || fallbackMessage });
}

// Get all menu items
router.get("/", async (req, res) => {
  try {
    res.json(await listAdminMenu());
  } catch (err) {
    sendFailure(res, err, "Could not load the menu.");
  }
});

// Add a new menu item
router.post("/", async (req, res) => {
  const parsed = parseMenuItem(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  // Additional product properties
  const isAvailable = req.body?.isAvailable !== undefined ? Boolean(req.body.isAvailable) : true;
  const itemData = {
    ...parsed.value,
    isAvailable,
  };

  try {
    const item = await createMenuItem(itemData);
    recordEvent({
      type: "MENU_ITEM_CREATED",
      category: "menu",
      severity: "success",
      message: `Created product "${item.name}" (Rs ${item.price}, Category: ${item.category})`,
      ip: cleanIp(req),
      details: { itemId: item._id, name: item.name, price: item.price, category: item.category },
    });
    res.status(201).json(item);
  } catch (err) {
    sendFailure(res, err, "Could not add the menu item.");
  }
});

// Update a menu item
router.put("/:id", async (req, res) => {
  const parsed = parseMenuItem(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  const isAvailable = req.body?.isAvailable !== undefined ? Boolean(req.body.isAvailable) : undefined;
  const updateData = { ...parsed.value };
  if (isAvailable !== undefined) updateData.isAvailable = isAvailable;

  try {
    const updated = await updateMenuItem(req.params.id, updateData);
    recordEvent({
      type: "MENU_ITEM_UPDATED",
      category: "menu",
      severity: "info",
      message: `Updated product "${updated.name}" (Rs ${updated.price})`,
      ip: cleanIp(req),
      details: { itemId: updated._id, name: updated.name },
    });
    res.json(updated);
  } catch (err) {
    sendFailure(res, err, "Could not update the menu item.");
  }
});

// Toggle availability status
router.patch("/:id/availability", async (req, res) => {
  const { isAvailable } = req.body || {};
  if (typeof isAvailable !== "boolean") {
    return res.status(400).json({ message: "Field 'isAvailable' must be a boolean." });
  }

  try {
    const updated = await toggleProductAvailability(req.params.id, isAvailable);
    const actualAvailable = Boolean(updated.isAvailable);
    recordEvent({
      type: "PRODUCT_AVAILABILITY_CHANGED",
      category: "menu",
      severity: actualAvailable ? "success" : "warning",
      message: `Product "${updated.name}" marked as ${actualAvailable ? "Available" : "Not Available"}`,
      ip: cleanIp(req),
      details: { itemId: updated._id, isAvailable: actualAvailable },
    });
    res.json(updated);
  } catch (err) {
    sendFailure(res, err, "Could not update availability.");
  }
});

// Delete a menu item
router.delete("/:id", async (req, res) => {
  try {
    const result = await deleteMenuItem(req.params.id);
    recordEvent({
      type: "MENU_ITEM_DELETED",
      category: "menu",
      severity: "warning",
      message: `Deleted product ID ${req.params.id}`,
      ip: cleanIp(req),
      details: { itemId: req.params.id },
    });
    res.json(result);
  } catch (err) {
    sendFailure(res, err, "Could not delete the menu item.");
  }
});

module.exports = router;
