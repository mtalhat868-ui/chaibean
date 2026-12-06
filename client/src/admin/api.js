import { apiUrl, apiFetch } from "../lib/mediaUrl";
import { safeJson } from "../lib/apiClient";

// Keep session metadata strictly in memory — zero tokens or personal data in Web Storage.
let inMemoryActive = false;
let inMemorySessionMeta = null;

// Clean up any legacy storage keys from earlier builds on module load.
try {
  sessionStorage.removeItem("chaibean-admin-active");
  sessionStorage.removeItem("chaibean-admin-session");
  sessionStorage.removeItem("chaibean-admin-token");
  localStorage.removeItem("chaibean-admin-active");
  localStorage.removeItem("chaibean-admin-session");
  localStorage.removeItem("chaibean-admin-token");
} catch {
  // Ignore blocked storage
}

/**
 * Returns truthy session status indicator if an active session is established in memory.
 * Authentication is enforced exclusively via HttpOnly cookies.
 */
export function getToken() {
  return inMemoryActive ? "active" : "";
}

export function setToken(_ignoredToken, meta = null) {
  inMemoryActive = true;
  if (meta) {
    inMemorySessionMeta = { ...meta };
  }
}

export function getSessionMeta() {
  return inMemorySessionMeta;
}

export function clearToken() {
  inMemoryActive = false;
  inMemorySessionMeta = null;
}

export async function adminFetch(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  if (options.body && typeof options.body === "string" && !isFormData && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  // Add CSRF header for state-changing requests with cookie credentials
  const method = (options.method || "GET").toUpperCase();
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    headers["X-Requested-With"] = "XMLHttpRequest";
  }

  try {
    const response = await fetch(apiUrl(path), {
      ...options,
      headers,
      credentials: "include", // Send HttpOnly cookie across requests
    });
    const renewedExpHeader = response.headers.get("X-Session-Expires");
    if (renewedExpHeader && inMemorySessionMeta) {
      const parsedExp = Number(renewedExpHeader);
      if (Number.isFinite(parsedExp) && parsedExp > 0) {
        inMemorySessionMeta = {
          ...inMemorySessionMeta,
          expiresTimestamp: parsedExp,
          expiresAt: new Date(parsedExp).toISOString(),
        };
      }
    }
    const data = (await safeJson(response)) || {};

    if (response.status === 401) {
      if (data.code !== "INVALID_CURRENT_PASSWORD") {
        clearToken();
      }
      const error = new Error(data.message || "Your session has expired. Please sign in again.");
      error.status = 401;
      error.code = data.code || "AUTH_EXPIRED";
      error.attemptsRemaining = data.attemptsRemaining;
      throw error;
    }

    if (response.status === 429) {
      const error = new Error(data.message || "Maximum login attempts exceeded. Access temporarily locked.");
      error.status = 429;
      error.retryAfterSeconds = data.retryAfterSeconds || 900;
      error.locked = data.locked || true;
      error.attemptsRemaining = 0;
      throw error;
    }

    if (!response.ok) {
      const error = new Error(data.message || `Request failed (${response.status})`);
      error.status = response.status;
      error.data = data;
      error.attemptsRemaining = data.attemptsRemaining;
      throw error;
    }

    return data;
  } catch (err) {
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      const netErr = new Error("Cannot connect to server. Check your network or server status.");
      netErr.status = 0;
      throw netErr;
    }
    throw err;
  }
}

export async function adminLogin({ username, password }) {
  const response = await fetch(apiUrl("/api/admin/login"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    credentials: "include",
    body: JSON.stringify({ username, password }),
  });

  const data = (await safeJson(response)) || {};

  if (response.status === 429) {
    const error = new Error(data.message || "Account locked due to multiple failed login attempts.");
    error.status = 429;
    error.retryAfterSeconds = data.retryAfterSeconds || 900;
    error.locked = true;
    error.attemptsRemaining = 0;
    throw error;
  }

  if (!response.ok) {
    const error = new Error(data.message || "Authentication rejected by server.");
    error.status = response.status;
    error.attemptsRemaining = data.attemptsRemaining;
    error.locked = data.locked;
    error.retryAfterSeconds = data.retryAfterSeconds;
    throw error;
  }

  setToken(data.token, {
    role: data.role || "owner",
    username: data.username || "",
    ownerName: data.ownerName || "Cafe Owner",
    designation: data.designation || "Owner & Master Roaster",
    avatarUrl: data.avatarUrl || "",
    email: data.email || "",
    expiresAt: data.expiresAt,
    expiresTimestamp: data.expiresTimestamp || (data.expiresAt ? new Date(data.expiresAt).getTime() : Date.now() + 30 * 60 * 1000),
    expiresInMinutes: data.expiresInMinutes || 30,
  });

  return data;
}

export async function adminLogout() {
  try {
    await adminFetch("/api/admin/logout", { method: "POST" });
  } catch {
    // If request fails (e.g. offline), still proceed with client token clearing
  } finally {
    clearToken();
  }
}

export async function renewAdminSession() {
  const data = await adminFetch("/api/admin/session/renew", { method: "POST" });
  if (data && data.expiresTimestamp) {
    const prevMeta = getSessionMeta() || {};
    setToken(getToken() || "cookie_session", {
      ...prevMeta,
      expiresAt: data.expiresAt,
      expiresTimestamp: data.expiresTimestamp,
      expiresInMinutes: data.expiresInMinutes || 30,
    });
  }
  return data;
}

export async function verifyAdminSession() {
  try {
    const data = await adminFetch("/api/admin/verify");
    if (data && data.valid) {
      const prevMeta = getSessionMeta() || {};
      setToken(getToken() || "cookie_session", {
        ...prevMeta,
        role: data.role || "owner",
        username: data.username || prevMeta.username || "",
        ownerName: data.ownerName || prevMeta.ownerName || "Cafe Owner",
        designation: data.designation || prevMeta.designation || "Owner & Master Roaster",
        avatarUrl: data.avatarUrl || prevMeta.avatarUrl || "",
        email: data.email || prevMeta.email || "",
        expiresAt: data.expiresAt || prevMeta.expiresAt,
        expiresTimestamp: data.expiresTimestamp || prevMeta.expiresTimestamp,
      });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

// Media Uploads (FormData -> Cloudinary in prod, local disk in dev)
export async function uploadAdminImage(file, folder = "products") {
  const formData = new FormData();
  formData.append("image", file);
  return adminFetch(`/api/admin/uploads?folder=${encodeURIComponent(folder)}`, {
    method: "POST",
    body: formData,
  });
}

export async function deleteAdminImage({ url = "", publicId = "" } = {}) {
  return adminFetch("/api/admin/uploads", {
    method: "DELETE",
    body: JSON.stringify({ url, publicId }),
  });
}

// Owner Profile
export async function getAdminProfile() {
  return adminFetch("/api/admin/profile");
}

export async function updateAdminProfile(profileData) {
  const result = await adminFetch("/api/admin/profile", {
    method: "PUT",
    body: JSON.stringify(profileData),
  });
  if (result?.profile) {
    const meta = getSessionMeta() || {};
    setToken(getToken(), {
      ...meta,
      username: result.profile.username || meta.username,
      ownerName: result.profile.ownerName || meta.ownerName,
      designation: result.profile.designation || meta.designation,
      avatarUrl: result.profile.avatarUrl || "",
      email: result.profile.email || meta.email,
    });
  }
  return result;
}

export async function updateAdminUsername(currentPassword, newUsername) {
  const result = await adminFetch("/api/admin/credentials/username", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newUsername }),
  });
  if (result?.username) {
    const meta = getSessionMeta() || {};
    setToken(getToken(), {
      ...meta,
      username: result.username,
      ownerName: result.profile?.ownerName || meta.ownerName,
    });
  }
  return result;
}

// Overview
export async function getOverview() {
  return adminFetch("/api/admin/overview");
}

// Sales
export async function getSales() {
  return adminFetch("/api/admin/sales");
}

// Orders
export async function getOrders(status = "all", search = "", page = 1, limit = 25) {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  if (search) params.set("search", search);
  params.set("page", String(page));
  params.set("limit", String(limit));
  return adminFetch(`/api/admin/orders?${params.toString()}`);
}

export async function updateOrderStatus(id, status, details = {}) {
  return adminFetch(`/api/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, ...details }),
  });
}

export async function sendCustomerMessage(id, message) {
  return adminFetch(`/api/admin/orders/${id}/message`, {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

// Products
export async function getProducts() {
  return adminFetch("/api/admin/menu");
}

export async function createProduct(productData) {
  return adminFetch("/api/admin/menu", {
    method: "POST",
    body: JSON.stringify(productData),
  });
}

export async function updateProduct(id, productData) {
  return adminFetch(`/api/admin/menu/${id}`, {
    method: "PUT",
    body: JSON.stringify(productData),
  });
}

export async function toggleProductAvailability(id, isAvailable) {
  return adminFetch(`/api/admin/menu/${id}/availability`, {
    method: "PATCH",
    body: JSON.stringify({ isAvailable }),
  });
}

export async function deleteProduct(id) {
  return adminFetch(`/api/admin/menu/${id}`, {
    method: "DELETE",
  });
}

// Customers
export async function getCustomers() {
  return adminFetch("/api/admin/customers");
}

// Reports
export async function getReports() {
  return adminFetch("/api/admin/reports");
}

export async function updateReportStatus(id, status, adminNotes = "") {
  return adminFetch(`/api/admin/reports/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, adminNotes }),
  });
}

// Returns
export async function getReturns() {
  return adminFetch("/api/admin/returns");
}

export async function updateReturnStatus(id, data) {
  return adminFetch(`/api/admin/returns/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

// Discounts
export async function getDiscounts() {
  return adminFetch("/api/admin/discounts");
}

export async function createDiscount(data) {
  return adminFetch("/api/admin/discounts", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateDiscount(id, data) {
  return adminFetch(`/api/admin/discounts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function revokeDiscount(id) {
  return adminFetch(`/api/admin/discounts/${id}`, {
    method: "DELETE",
  });
}

// Notifications & Health
export async function getNotifications(limit = 30) {
  return adminFetch(`/api/admin/notifications?limit=${limit}`);
}

export async function markNotificationRead(id) {
  return adminFetch(`/api/admin/notifications/${id}/read`, { method: "PATCH" });
}

export async function markAllNotificationsRead() {
  return adminFetch("/api/admin/notifications/read-all", { method: "POST" });
}

export async function checkBackendHealth() {
  const res = await apiFetch("/api/health");
  return (await safeJson(res)) || {};
}

// Search
export async function searchAll(query) {
  return adminFetch(`/api/admin/search?q=${encodeURIComponent(query || "")}`);
}

// Admin Password Management
export async function changeAdminPassword({ currentPassword, newPassword }) {
  return adminFetch("/api/admin/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Logs
export async function getLogs(limit = 50, category = null) {
  const params = new URLSearchParams({ limit: String(limit) });
  if (category) params.set("category", category);
  return adminFetch(`/api/admin/logs?${params.toString()}`);
}

// Bookings - admin
export async function getBookings() {
  return adminFetch("/api/admin/bookings");
}

export async function updateBookingStatus(id, status, adminMessage = "") {
  return adminFetch(`/api/admin/bookings/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status, adminMessage }),
  });
}

// Public booking lookup
export async function lookupBooking(ref, email, phone) {
  const params = new URLSearchParams({ ref });
  if (email) params.set("email", email);
  if (phone) params.set("phone", phone);
  const res = await apiFetch(`/api/bookings/lookup?${params.toString()}`);
  const data = (await safeJson(res)) || {};
  if (!res.ok) throw new Error(data.message || "Lookup failed");
  return data;
}

// Takeaway orders - admin
export async function getTakeawayOrders(status = "all", search = "") {
  const params = new URLSearchParams();
  if (status && status !== "all") params.set("status", status);
  if (search) params.set("search", search);
  return adminFetch(`/api/admin/orders/takeaway?${params.toString()}`);
}

export async function updateTakeawayStatus(id, status, adminMessage = "") {
  return adminFetch(`/api/admin/orders/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, adminMessage }),
  });
}

// Public takeaway order lookup
export async function lookupOrder(orderNumber, email, phone) {
  const params = new URLSearchParams({ orderNumber });
  if (email) params.set("email", email);
  if (phone) params.set("phone", phone);
  const res = await apiFetch(`/api/orders/lookup?${params.toString()}`);
  const data = (await safeJson(res)) || {};
  if (!res.ok) throw new Error(data.message || "Order lookup failed");
  return data;
}

// Public menu
export async function getPublicMenu() {
  const res = await apiFetch("/api/menu");
  const data = (await safeJson(res)) || [];
  return Array.isArray(data) ? data : (data.items || []);
}

// Public takeaway order submission
export async function submitTakeawayOrder(orderData) {
  const res = await apiFetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...orderData, orderType: "takeaway" }),
  });
  const data = (await safeJson(res)) || {};
  if (!res.ok) throw new Error(data.message || "Could not place order.");
  return data;
}
