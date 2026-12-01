const ORDER_STATUS_FILTERS = ["all", "pending", "confirmed", "completed", "rejected", "cancelled", "returned"];
const ORDER_TYPES = ["all", "dine-in", "takeaway"];
const LOG_CATEGORIES = ["all", "auth", "security", "order", "admin", "booking", "menu", "report"];

/**
 * Express 5 re-parses req.query on every access, so mutating it is a no-op.
 * Read only string values and ignore objects such as ?status[$gt]=.
 */
function queryString(query, key, max = 200) {
  const value = query?.[key];
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function queryEnum(query, key, allowed, fallback) {
  const value = queryString(query, key, 40);
  return allowed.includes(value) ? value : fallback;
}

function queryInt(query, key, { min = 1, max = 100, fallback = 1 } = {}) {
  const raw = query?.[key];
  if (typeof raw !== "string" || !/^\d+$/.test(raw)) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) return fallback;
  return parsed;
}

module.exports = {
  ORDER_STATUS_FILTERS,
  ORDER_TYPES,
  LOG_CATEGORIES,
  queryString,
  queryEnum,
  queryInt,
};
