export const CART_STORAGE_KEY = "chaibean-takeaway-cart";

export function readCart() {
  try {
    const raw = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return raw;
  } catch {
    return {};
  }
}

export function getCartCount(cart = readCart()) {
  if (!cart || typeof cart !== "object") return 0;
  return Object.values(cart).reduce((sum, qty) => sum + (Number(qty) > 0 ? Number(qty) : 0), 0);
}

export function addToCart(itemId, delta = 1) {
  if (!itemId) return readCart();
  const key = String(itemId);
  const current = readCart();
  const nextQty = Math.max(0, (Number(current[key]) || 0) + delta);
  const next = { ...current };
  if (nextQty === 0) {
    delete next[key];
  } else {
    next[key] = nextQty;
  }
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("chaibean-cart-updated"));
    }
  } catch {
    // ignore storage errors
  }
  return next;
}

export function clearCart() {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("chaibean-cart-updated"));
    }
  } catch {
    // ignore storage errors
  }
  return {};
}
