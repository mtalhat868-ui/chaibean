import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { createRequire } from "module";

const require = createRequire(import.meta.url);
process.env.NODE_ENV = "test";
process.env.DEMO_MODE = "true";
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { app, server } = require("../index");
const { signToken } = require("../middleware/requireAdmin");
const { isBcryptHash, getPasswordHash, authenticateAdminCredentials } = require("../services/passwordStore");
const AdminProfile = require("../models/AdminProfile");
const Order = require("../models/Order");
const Booking = require("../models/Booking");
const Report = require("../models/Report");
const MenuItem = require("../models/MenuItem");
const Discount = require("../models/Discount");
const RevokedToken = require("../models/RevokedToken");
const LockoutState = require("../models/LockoutState");
const AuditLog = require("../models/AuditLog");

async function withMockedDb(overrides, fn) {
  const origReady = mongoose.connection.readyState;
  const origRevokedFind = RevokedToken.findOne;
  const origAdminFind = AdminProfile.findOne;
  const origLockUpdate = LockoutState.findOneAndUpdate;
  const origLockDelete = LockoutState.deleteOne;
  const origAuditCreate = AuditLog.create;
  const origOrderCount = Order.countDocuments;

  try {
    Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true, writable: true });
    RevokedToken.findOne = () => Promise.resolve(null);
    AdminProfile.findOne = () => ({
      sort: () => ({
        select: () => ({ lean: () => Promise.resolve(null) }),
      }),
    });
    LockoutState.findOneAndUpdate = () => Promise.resolve(null);
    LockoutState.deleteOne = () => Promise.resolve({ deletedCount: 0 });
    AuditLog.create = () => Promise.resolve(null);
    Order.countDocuments = () => Promise.resolve(0);

    if (overrides) await overrides();
    return await fn();
  } finally {
    RevokedToken.findOne = origRevokedFind;
    AdminProfile.findOne = origAdminFind;
    LockoutState.findOneAndUpdate = origLockUpdate;
    LockoutState.deleteOne = origLockDelete;
    AuditLog.create = origAuditCreate;
    Order.countDocuments = origOrderCount;
    Object.defineProperty(mongoose.connection, "readyState", { value: origReady, configurable: true, writable: true });
  }
}

describe("ChaiBean API Automated Security & Logic Test Suite", () => {
  let validAdminToken;

  beforeAll(() => {
    process.env.NODE_ENV = "test";
    process.env.DEMO_MODE = "true";
    const session = signToken("Talha");
    validAdminToken = session.token;
  });

  afterAll(() => {
    if (server && server.close) {
      server.close();
    }
  });

  describe("Public Health & Informational Endpoints", () => {
    it("GET / returns 200 with API status and database state", async () => {
      const res = await request(app).get("/");
      expect(res.status).toBe(200);
      expect(res.body.name).toBe("ChaiBean Artisan API");
      expect(res.body.status).toBe("running");
    });

    it("GET /api/health returns 200 with operational status", async () => {
      const res = await request(app).get("/api/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });

    it("GET /api/menu returns array of items with cache headers", async () => {
      const res = await request(app).get("/api/menu");
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.headers["cache-control"]).toBeDefined();
    });

    it("Rejects disallowed CORS origin with HTTP 403", async () => {
      const res = await request(app)
        .get("/api/health")
        .set("Origin", "http://unauthorized-origin.com");
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/cors|not permitted/i);
    });
  });

  describe("Public Input Validation & Anti-Spam Mechanisms", () => {
    it("POST /api/bookings rejects past reservation dates", async () => {
      const res = await request(app)
        .post("/api/bookings")
        .send({
          name: "Test Customer",
          phone: "+92 300 1234567",
          date: "2020-01-01",
          time: "19:00",
          guests: 2,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/past/i);
    });

    it("POST /api/bookings rejects times outside operating hours (e.g. 03:00)", async () => {
      const tomorrow = new Date(Date.now() + 24 * 3600000).toISOString().slice(0, 10);
      const res = await request(app)
        .post("/api/bookings")
        .send({
          name: "Test Customer",
          phone: "+92 300 1234567",
          date: tomorrow,
          time: "03:00",
          guests: 2,
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/available between/i);
    });

    it("POST /api/bookings rejects honeypot spam traps silently with 201", async () => {
      const tomorrow = new Date(Date.now() + 24 * 3600000).toISOString().slice(0, 10);
      const res = await request(app)
        .post("/api/bookings")
        .send({
          name: "Spam Bot",
          phone: "+92 300 1234567",
          date: tomorrow,
          time: "19:00",
          guests: 2,
          _gotcha: "spam content",
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it("POST /api/reports validates category whitelist and email format", async () => {
      const res = await request(app)
        .post("/api/reports")
        .send({
          customerName: "Patron",
          customerEmail: "not-an-email",
          category: "Invalid Category Here",
          message: "Great coffee today!",
        });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/category/i);
    });

    it("POST /api/reports discards honeypot spam silently with 201", async () => {
      const res = await request(app)
        .post("/api/reports")
        .send({
          customerName: "Spam Bot",
          category: "General Feedback",
          message: "Buy cheap products online",
          _gotcha: "spam trap content",
        });
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it("GET /api/orders/:orderNumber requires verification and returns safe fields only (M3)", async () => {
      const origReady = mongoose.connection.readyState;
      const origFindOne = Order.findOne;
      try {
        Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
        Order.findOne = () => ({
          lean: () =>
            Promise.resolve({
              orderNumber: "CB-2026-101001",
              orderType: "dine-in",
              status: "confirmed",
              items: [{ name: "Kadak Chai", quantity: 2, price: 250 }],
              subtotal: 500,
              discountAmount: 0,
              totalAmount: 500,
              tableNumber: "Table 4",
              customerPhone: "+923001234567",
              customerEmail: "secret@example.com",
              notes: "Private staff note",
              messagesSent: [{ message: "Internal", sender: "Admin" }],
              createdAt: new Date().toISOString(),
            }),
        });

        const unverified = await request(app).get("/api/orders/CB-2026-101001");
        expect(unverified.status).toBe(400);

        const res = await request(app).get("/api/orders/CB-2026-101001?phone=%2B923001234567");
        expect(res.status).toBe(200);
        expect(res.body.orderNumber).toBe("CB-2026-101001");
        expect(res.body.status).toBeDefined();
        expect(Array.isArray(res.body.items)).toBe(true);
        expect(res.body.totalAmount).toBeDefined();
        expect(res.body.tableNumber).toBeDefined();
        expect(res.body.createdAt).toBeDefined();
        // Ensure sensitive data is not leaked
        expect(res.body.customerPhone).toBeUndefined();
        expect(res.body.customerEmail).toBeUndefined();
        expect(res.body.notes).toBeUndefined();
        expect(res.body.messagesSent).toBeUndefined();
      } finally {
        Order.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, "readyState", { value: origReady, configurable: true });
      }
    });

    it("GET /api/orders/:orderNumber returns 404 for unknown order number (M3)", async () => {
      const origReady = mongoose.connection.readyState;
      const origFindOne = Order.findOne;
      try {
        Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
        Order.findOne = () => ({ lean: () => Promise.resolve(null) });

        const res = await request(app).get("/api/orders/CB-2026-999999?phone=03001234567");
        expect(res.status).toBe(404);
        expect(res.body.message).toMatch(/order not found/i);
      } finally {
        Order.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, "readyState", { value: origReady, configurable: true });
      }
    });

    it("GET /api/orders/:orderNumber returns 400 for malformed order number", async () => {
      const res = await request(app).get("/api/orders/INVALID-FORMAT-123");
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid order number format/i);
    });
  });

  describe("Admin Authentication & Authorization Guards", () => {
    it("Rejects unauthenticated requests to protected endpoints with HTTP 401", async () => {
      const res = await request(app).get("/api/admin/overview");
      expect(res.status).toBe(401);
      expect(res.body.code).toBe("AUTH_EXPIRED");
      expect(res.headers["cache-control"]).toMatch(/no-store/i);
    });

    it("Rejects invalid / forged tokens with HTTP 401", async () => {
      const res = await request(app)
        .get("/api/admin/orders")
        .set("Authorization", "Bearer invalid.signature.token");
      expect(res.status).toBe(401);
    });

    it("Permits authorized administrative requests with valid signed HttpOnly cookie", async () => {
      const origFind = Order.find;
      try {
        await withMockedDb(null, async () => {
          Order.find = () => ({
            sort: () => ({
              skip: () => ({
                limit: () => ({ lean: () => Promise.resolve([]) }),
              }),
              limit: () => ({ lean: () => Promise.resolve([]) }),
              lean: () => Promise.resolve([]),
            }),
          });
          const res = await request(app)
            .get("/api/admin/orders")
            .set("Cookie", `sid=${validAdminToken}`);
          expect(res.status).toBe(200);
          expect(res.body.orders).toBeDefined();
        });
      } finally {
        Order.find = origFind;
      }
    });

    it("POST /api/admin/login rejects incorrect password cleanly", async () => {
      const res = await request(app)
        .post("/api/admin/login")
        .send({
          username: "Talha",
          password: "IncorrectPassword123!",
        });
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/invalid username or password/i);
    });

    it("passwordStore helper functions validate bcrypt hash and env fallback correctly", async () => {
      expect(isBcryptHash("$2a$10$wE96c2w9KjA60iHjO3G7..0a2Yk0h.dF3g6Z9Qe7W1l8T0o5Z0p3q")).toBe(true);
      expect(isBcryptHash("plain_text_password")).toBe(false);
      expect(isBcryptHash("$2a$too_short")).toBe(false);

      const hash = await getPasswordHash();
      // Should fall back to valid bcrypt hash in env or null
      if (process.env.ADMIN_PASSWORD_HASH && isBcryptHash(process.env.ADMIN_PASSWORD_HASH)) {
        expect(hash).toBe(process.env.ADMIN_PASSWORD_HASH);
      }
    });

    it("POST /api/admin/change-password rejects unauthenticated request with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/admin/change-password")
        .send({
          currentPassword: "OldPassword123!",
          newPassword: "NewPassword123!",
        });
      expect(res.status).toBe(401);
    });

    it("POST /api/admin/change-password validates input constraints (400 for short or missing)", async () => {
      // Missing passwords
      const resMissing = await request(app)
        .post("/api/admin/change-password")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .send({});
      expect(resMissing.status).toBe(400);

      // Short password (< 8 chars)
      const resShort = await request(app)
        .post("/api/admin/change-password")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .send({
          currentPassword: "SomeCurrentPassword123!",
          newPassword: "short",
        });
      expect(resShort.status).toBe(400);
      expect(resShort.body.message).toMatch(/between 8 and 72 characters/i);

      // Same password
      const resSame = await request(app)
        .post("/api/admin/change-password")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .send({
          currentPassword: "IdenticalPassword123!",
          newPassword: "IdenticalPassword123!",
        });
      expect(resSame.status).toBe(400);
      expect(resSame.body.message).toMatch(/different from your current password/i);
    });

    it("POST /api/admin/change-password rejects incorrect current password with HTTP 401", async () => {
      const res = await request(app)
        .post("/api/admin/change-password")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .send({
          currentPassword: "WrongCurrentPassword123!",
          newPassword: "NewValidPassword123!",
        });
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/current password is incorrect/i);
    });

    it("verifyAdminPassword authenticates against MongoDB passwordHash when present", async () => {
      const { verifyAdminPassword } = require("../middleware/requireAdmin");

      const customPassword = "SecureMongoDbPassword123!";
      const customHash = await bcrypt.hash(customPassword, 10);

      const origFindOne = AdminProfile.findOne;
      const origReadyState = mongoose.connection.readyState;

      try {
        Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
        AdminProfile.findOne = () => ({
          sort: () => ({
            select: () => Promise.resolve({ passwordHash: customHash }),
          }),
        });

        const matches = await verifyAdminPassword(customPassword);
        expect(matches).toBe(true);

        const wrongMatches = await verifyAdminPassword("TotallyIncorrectPassword123!");
        expect(wrongMatches).toBe(false);
      } finally {
        AdminProfile.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, "readyState", { value: origReadyState, configurable: true });
      }
    });
  });

  describe("Administrative Logic Rules & State Machine", () => {
    it("Disallows illegal order transitions (e.g., completed cannot transition back to pending)", async () => {
      const origFindById = Order.findById;
      try {
        await withMockedDb(null, async () => {
          Order.findById = () => ({
            lean: () =>
              Promise.resolve({
                _id: "507f1f77bcf86cd799439011",
                orderNumber: "CB-2026-101",
                status: "completed",
              }),
          });

          const res = await request(app)
            .patch("/api/admin/orders/507f1f77bcf86cd799439011/status")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ status: "pending" });
          expect(res.status).toBe(400);
          expect(res.body.message).toMatch(/illegal status transition/i);
        });
      } finally {
        Order.findById = origFindById;
      }
    });

    it("Validates discount date ranges (expiry must be strictly after start date)", async () => {
      await withMockedDb(null, async () => {
        const res = await request(app)
          .post("/api/admin/discounts")
          .set("Cookie", `sid=${validAdminToken}`)
          .set("X-Requested-With", "XMLHttpRequest")
          .send({
            menuItemId: "507f1f77bcf86cd799439012",
            discountPercentage: 20,
            startDate: "2026-12-01",
            endDate: "2026-11-01", // End before start
          });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/after the start date/i);
      });
    });

    it("Discounts do not apply when scheduled for future date (start date respected)", async () => {
      await withMockedDb(null, async () => {
        await request(app)
          .post("/api/admin/discounts")
          .set("Cookie", `sid=${validAdminToken}`)
          .set("X-Requested-With", "XMLHttpRequest")
          .send({
            menuItemId: "mem_menu_1",
            discountPercentage: 50,
            startDate: "2028-01-01",
            endDate: "2028-02-01",
          });
      });

      // Fetch public menu
      const menuRes = await request(app).get("/api/menu");
      expect(menuRes.status).toBe(200);
      const item = menuRes.body.find((m) => m._id === "mem_menu_1");
      if (item) {
        expect(item.discountedPrice).toBeNull();
        expect(item.discountPercentage).toBe(0);
      }
    });
  });

  describe("Security Hardening & Bug-Fix Regressions", () => {
    it("Public /api/debug/ip endpoint is removed", async () => {
      const res = await request(app).get("/api/debug/ip");
      expect(res.status).toBe(404);
    });

    it("POST /api/admin/unlock requires dedicated ADMIN_RECOVERY_KEY and rejects SESSION_SECRET", async () => {
      const origKey = process.env.ADMIN_RECOVERY_KEY;
      try {
        delete process.env.ADMIN_RECOVERY_KEY;
        const resDisabled = await request(app)
          .post("/api/admin/unlock")
          .send({ recoveryKey: process.env.SESSION_SECRET || "any" });
        expect(resDisabled.status).toBe(503);

        process.env.ADMIN_RECOVERY_KEY = "dedicated_recovery_key_at_least_32_characters_long";
        const resWrong = await request(app)
          .post("/api/admin/unlock")
          .send({ recoveryKey: "wrong_key" });
        expect(resWrong.status).toBe(403);

        const resValid = await request(app)
          .post("/api/admin/unlock")
          .send({ recoveryKey: process.env.ADMIN_RECOVERY_KEY });
        expect(resValid.status).toBe(200);
        expect(resValid.body.success).toBe(true);
      } finally {
        if (origKey !== undefined) process.env.ADMIN_RECOVERY_KEY = origKey;
        else delete process.env.ADMIN_RECOVERY_KEY;
      }
    });

    it("POST /api/admin/orders/:id/message saves customer note and returns order object", async () => {
      const origFindById = Order.findById;
      try {
        await withMockedDb(null, async () => {
          const mockOrderDoc = {
            _id: "507f1f77bcf86cd799439021",
            orderNumber: "CB-2026-222",
            customerName: "Ayesha",
            messagesSent: [],
            save: async () => true,
            toObject() {
              return {
                _id: this._id,
                orderNumber: this.orderNumber,
                customerName: this.customerName,
                messagesSent: this.messagesSent,
              };
            },
          };
          Order.findById = () => Promise.resolve(mockOrderDoc);

          const res = await request(app)
            .post("/api/admin/orders/507f1f77bcf86cd799439021/message")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ message: "Your table & chai are ready!" });

          expect(res.status).toBe(200);
          expect(res.body.success).toBe(true);
          expect(res.body.order).toBeDefined();
          expect(res.body.order.orderNumber).toBe("CB-2026-222");
          expect(res.body.order.messagesSent).toHaveLength(1);
          expect(res.body.order.messagesSent[0].message).toBe("Your table & chai are ready!");
        });
      } finally {
        Order.findById = origFindById;
      }
    });

    it("GET /api/bookings/lookup matches formatted phone numbers consistently", async () => {
      const origReady = mongoose.connection.readyState;
      const origFindOne = Booking.findOne;
      try {
        Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
        Booking.findOne = () => ({
          lean: () =>
            Promise.resolve({
              bookingRef: "CB-2026-555",
              name: "Zainab",
              email: "zainab@example.com",
              phone: "+92 300 123 4567",
              date: "2026-12-01",
              time: "18:00",
              guests: 4,
              status: "confirmed",
            }),
        });

        const res = await request(app)
          .get("/api/bookings/lookup")
          .query({ ref: "CB-2026-555", phone: "+92-300-1234567" });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.booking.bookingRef).toBe("CB-2026-555");
        expect(res.body.booking.phone).toBeUndefined();
      } finally {
        Booking.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, "readyState", { value: origReady, configurable: true });
      }
    });

    it("authenticateAdminCredentials does not fall back to .env when DB AdminProfile has passwordHash", async () => {
      const origReady = mongoose.connection.readyState;
      const origFindOne = AdminProfile.findOne;
      try {
        Object.defineProperty(mongoose.connection, "readyState", { value: 1, configurable: true });
        const dbHash = await bcrypt.hash("DbOnlyPassword123!", 10);
        AdminProfile.findOne = () => ({
          sort: () => ({
            select: () =>
              Promise.resolve({
                username: "custom_owner",
                email: "custom@chaibean.com",
                ownerName: "Custom Owner",
                designation: "Owner",
                avatarUrl: "",
                passwordHash: dbHash,
              }),
          }),
        });

        const dbAuth = await authenticateAdminCredentials("custom_owner", "DbOnlyPassword123!");
        expect(dbAuth.valid).toBe(true);

        // Even if .env has ADMIN_USERNAME=admin, it must NOT bypass DB credentials
        const envFallbackAttempt = await authenticateAdminCredentials("admin", "anything");
        expect(envFallbackAttempt.valid).toBe(false);
      } finally {
        AdminProfile.findOne = origFindOne;
        Object.defineProperty(mongoose.connection, "readyState", { value: origReady, configurable: true });
      }
    });

    it("GET /health returns 200 with operational status", async () => {
      const res = await request(app).get("/health");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("ok");
    });

    it("POST /api/admin/uploads rejects spoofed magic bytes and accepts valid PNG, then deletes cleanly", async () => {
      const unauth = await request(app).post("/api/admin/uploads");
      expect(unauth.status).toBe(401);

      const spoofed = await request(app)
        .post("/api/admin/uploads?folder=products")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .attach("image", Buffer.from("<svg><script>alert(1)</script></svg>"), {
          filename: "evil.png",
          contentType: "image/png",
        });
      expect(spoofed.status).toBe(400);

      // Minimal valid 1x1 PNG header + bytes
      const pngBytes = Buffer.from(
        "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
        "hex"
      );
      const uploaded = await request(app)
        .post("/api/admin/uploads?folder=products")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .attach("image", pngBytes, { filename: "sample.png", contentType: "image/png" });
      expect(uploaded.status).toBe(201);
      expect(uploaded.body.url).toBeTruthy();

      const deleted = await request(app)
        .delete("/api/admin/uploads")
        .set("Cookie", `sid=${validAdminToken}`)
        .set("X-Requested-With", "XMLHttpRequest")
        .send({ url: uploaded.body.url, publicId: uploaded.body.publicId });
      expect(deleted.status).toBe(200);
      expect(deleted.body.deleted).toBe(true);
    });

    it("POST /api/reports creates a report (201) and rejects duplicate within 30s (C1)", async () => {
      const origCreate = Report.create;
      const savedDocs = [];
      try {
        await withMockedDb(null, async () => {
          Report.create = async (doc) => {
            const saved = { ...doc, _id: "507f1f77bcf86cd799439099" };
            savedDocs.push(saved);
            return { toObject: () => saved };
          };

          const payload = {
            customerName: "Bilal Ahmed",
            customerEmail: "bilal.c1@example.com",
            category: "Service Quality",
            message: "Loved the cardamom chai and quick service!",
          };

          const first = await request(app).post("/api/reports").send(payload);
          expect(first.status).toBe(201);
          expect(first.body.success).toBe(true);
          expect(first.body.report.reportNumber).toMatch(/^REP-/);
          expect(savedDocs).toHaveLength(1);

          const duplicate = await request(app).post("/api/reports").send(payload);
          expect(duplicate.status).toBe(400);
          expect(duplicate.body.message).toMatch(/recently submitted/i);
        });
      } finally {
        Report.create = origCreate;
      }
    });

    it("PATCH /api/admin/returns/:id handles approve, reject, refund, requested, and invalid input (C2)", async () => {
      const origFindById = Order.findById;
      try {
        await withMockedDb(null, async () => {
          const makeMockOrder = (status = "completed") => ({
            _id: "507f1f77bcf86cd799439031",
            orderNumber: "CB-2026-301",
            status,
            returnStatus: "requested",
            returnReason: "",
            save: async () => true,
            toObject() {
              return {
                _id: this._id,
                orderNumber: this.orderNumber,
                status: this.status,
                returnStatus: this.returnStatus,
                returnReason: this.returnReason,
              };
            },
          });

          // Approve -> sets returnStatus="approved" and order.status="returned"
          let mockOrder = makeMockOrder("completed");
          Order.findById = () => Promise.resolve(mockOrder);
          const approved = await request(app)
            .patch("/api/admin/returns/507f1f77bcf86cd799439031")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ returnStatus: "approved", returnReason: "Cold beverage" });
          expect(approved.status).toBe(200);
          expect(approved.body.returnStatus).toBe("approved");
          expect(approved.body.status).toBe("returned");
          expect(approved.body.returnReason).toBe("Cold beverage");

          // Reject -> keeps order.status="completed"
          mockOrder = makeMockOrder("completed");
          const rejected = await request(app)
            .patch("/api/admin/returns/507f1f77bcf86cd799439031")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ returnStatus: "rejected", returnReason: "Outside window" });
          expect(rejected.status).toBe(200);
          expect(rejected.body.returnStatus).toBe("rejected");
          expect(rejected.body.status).toBe("completed");

          // Refund -> sets returnStatus="refunded" and order.status="returned"
          mockOrder = makeMockOrder("completed");
          const refunded = await request(app)
            .patch("/api/admin/returns/507f1f77bcf86cd799439031")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ returnStatus: "refunded", returnReason: "Refunded to card" });
          expect(refunded.status).toBe(200);
          expect(refunded.body.returnStatus).toBe("refunded");
          expect(refunded.body.status).toBe("returned");

          // Invalid returnStatus -> 400
          const invalidStatus = await request(app)
            .patch("/api/admin/returns/507f1f77bcf86cd799439031")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ returnStatus: "bogus" });
          expect(invalidStatus.status).toBe(400);

          // Invalid ObjectId -> 400
          const invalidId = await request(app)
            .patch("/api/admin/returns/not-an-id")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ returnStatus: "approved" });
          expect(invalidId.status).toBe(400);
        });
      } finally {
        Order.findById = origFindById;
      }
    });

    it("uploadImageBuffer fails with 503 in production when Cloudinary is not configured (C6)", async () => {
      const { uploadImageBuffer } = require("../services/uploadService");
      const origEnv = process.env.NODE_ENV;
      const origAllow = process.env.ALLOW_LOCAL_UPLOADS;
      const origCloud = process.env.CLOUDINARY_CLOUD_NAME;
      try {
        process.env.NODE_ENV = "production";
        delete process.env.ALLOW_LOCAL_UPLOADS;
        delete process.env.CLOUDINARY_CLOUD_NAME;
        const pngBytes = Buffer.from(
          "89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082",
          "hex"
        );
        await expect(uploadImageBuffer(pngBytes, { folder: "products" })).rejects.toMatchObject({
          status: 503,
        });
      } finally {
        process.env.NODE_ENV = origEnv;
        if (origAllow !== undefined) process.env.ALLOW_LOCAL_UPLOADS = origAllow;
        else delete process.env.ALLOW_LOCAL_UPLOADS;
        if (origCloud !== undefined) process.env.CLOUDINARY_CLOUD_NAME = origCloud;
        else delete process.env.CLOUDINARY_CLOUD_NAME;
      }
    });

    it("H1: 5 failed login attempts on one username do not lock out a different username on the same IP", async () => {
      const { clearMemoryLockouts } = require("../middleware/requireAdmin");
      clearMemoryLockouts();
      await withMockedDb(null, async () => {
        for (let i = 0; i < 5; i++) {
          await request(app)
            .post("/api/admin/login")
            .send({ username: "attacker_guess", password: "wrong-password" });
        }
        const lockedPair = await request(app)
          .post("/api/admin/login")
          .send({ username: "attacker_guess", password: "wrong-password" });
        expect(lockedPair.status).toBe(429);

        const otherUser = await request(app)
          .post("/api/admin/login")
          .send({ username: "real_owner", password: "wrong-password" });
        expect(otherUser.status).toBe(401);
      });
      clearMemoryLockouts();
    });

    it("H2: order responses include allowedNext and support ready -> completed transitions", async () => {
      const origFind = Order.find;
      const origFindById = Order.findById;
      const origFindByIdAndUpdate = Order.findByIdAndUpdate;
      try {
        await withMockedDb(null, async () => {
          const mockOrder = {
            _id: "507f1f77bcf86cd799439041",
            orderNumber: "CB-2026-401",
            status: "confirmed",
          };
          Order.find = () => ({
            sort: () => ({ skip: () => ({ limit: () => ({ lean: () => Promise.resolve([mockOrder]) }) }) }),
          });
          Order.findById = () => ({ lean: () => Promise.resolve(mockOrder) });
          Order.findByIdAndUpdate = (_id, patch) =>
            Promise.resolve({ toObject: () => ({ ...mockOrder, ...patch }) });

          const listRes = await request(app)
            .get("/api/admin/orders")
            .set("Cookie", `sid=${validAdminToken}`);
          expect(listRes.status).toBe(200);
          expect(listRes.body.orders[0].allowedNext).toEqual(
            expect.arrayContaining(["ready", "completed", "cancelled"])
          );

          const readyRes = await request(app)
            .patch("/api/admin/orders/507f1f77bcf86cd799439041/status")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ status: "ready" });
          expect(readyRes.status).toBe(200);
          expect(readyRes.body.status).toBe("ready");
          expect(readyRes.body.allowedNext).toEqual(expect.arrayContaining(["completed", "cancelled"]));
        });
      } finally {
        Order.find = origFind;
        Order.findById = origFindById;
        Order.findByIdAndUpdate = origFindByIdAndUpdate;
      }
    });

    it("H3: PATCH /api/admin/menu/:id/availability sets explicit boolean rather than flipping", async () => {
      const origFindById = MenuItem.findById;
      try {
        await withMockedDb(null, async () => {
          const doc = {
            _id: "507f1f77bcf86cd799439051",
            name: "Masala Chai",
            isAvailable: false,
            save: async () => true,
            toObject() {
              return { _id: this._id, name: this.name, isAvailable: this.isAvailable };
            },
          };
          MenuItem.findById = () => Promise.resolve(doc);

          const res = await request(app)
            .patch("/api/admin/menu/507f1f77bcf86cd799439051/availability")
            .set("Cookie", `sid=${validAdminToken}`)
            .set("X-Requested-With", "XMLHttpRequest")
            .send({ isAvailable: false });
          expect(res.status).toBe(200);
          expect(res.body.isAvailable).toBe(false);
        });
      } finally {
        MenuItem.findById = origFindById;
      }
    });

    it("H4: public menu returns 503 when DB is down outside DEMO_MODE and includes unavailable items when DB is up", async () => {
      const { listPublicMenu, invalidateMenuCache } = require("../services/menuService");
      const origDemo = process.env.DEMO_MODE;
      const origFind = MenuItem.find;
      const origDiscFind = Discount.find;
      try {
        invalidateMenuCache();
        process.env.DEMO_MODE = "false";
        await expect(listPublicMenu()).rejects.toMatchObject({ status: 503 });

        await withMockedDb(null, async () => {
          MenuItem.find = () => ({
            sort: () => ({
              lean: () =>
                Promise.resolve([
                  { _id: "m1", name: "Chai", category: "Chai", price: 300, isAvailable: true },
                  { _id: "m2", name: "Sold Out Tart", category: "Snacks", price: 500, isAvailable: false },
                ]),
            }),
          });
          Discount.find = () => ({ lean: () => Promise.resolve([]) });
          const items = await listPublicMenu();
          expect(items).toHaveLength(2);
          expect(items.find((i) => i._id === "m2").isAvailable).toBe(false);
        });
      } finally {
        invalidateMenuCache();
        process.env.DEMO_MODE = origDemo;
        MenuItem.find = origFind;
        Discount.find = origDiscFind;
      }
    });

    it("H5: createPublicOrder computes discount from LIVE product price and createDiscount blocks overlaps", async () => {
      const { createPublicOrder } = require("../services/orderService");
      const { createDiscount } = require("../services/discountService");
      const origMenuFind = MenuItem.find;
      const origMenuFindById = MenuItem.findById;
      const origDiscFind = Discount.find;
      const origDiscFindOne = Discount.findOne;
      const origOrderCreate = Order.create;

      try {
        await withMockedDb(null, async () => {
          // Owner raised price from 400 to 1000 while a 20% discount (old snapshot discountedPrice=320) is active
          MenuItem.find = () => ({
            lean: () =>
              Promise.resolve([
                { _id: "507f1f77bcf86cd799439061", name: "Karachi Chai", category: "Chai", price: 1000, isAvailable: true },
              ]),
          });
          Discount.find = () => ({
            lean: () =>
              Promise.resolve([
                {
                  menuItemId: "507f1f77bcf86cd799439061",
                  discountPercentage: 20,
                  discountedPrice: 320, // stale snapshot
                  status: "active",
                  startDate: new Date(Date.now() - 3600000),
                  endDate: new Date(Date.now() + 3600000),
                },
              ]),
          });
          Order.create = async (doc) => ({ toObject: () => doc });

          const order = await createPublicOrder({
            customerName: "Sana Tariq",
            customerPhone: "+92 300 1234567",
            items: [{ menuItemId: "507f1f77bcf86cd799439061", quantity: 2 }],
          });
          expect(order.subtotal).toBe(2000);
          expect(order.discountAmount).toBe(400);
          expect(order.totalAmount).toBe(1600);
          expect(order.items[0].price).toBe(800);

          // Overlapping discount rejected with 409
          MenuItem.findById = () => ({
            lean: () => Promise.resolve({ _id: "507f1f77bcf86cd799439061", name: "Karachi Chai", price: 1000 }),
          });
          Discount.findOne = () => ({
            lean: () => Promise.resolve({ _id: "d1" }),
          });
          await expect(
            createDiscount({
              menuItemId: "507f1f77bcf86cd799439061",
              discountPercentage: 15,
              startDate: new Date(Date.now() + 60000).toISOString(),
              endDate: new Date(Date.now() + 7200000).toISOString(),
            })
          ).rejects.toMatchObject({ status: 409 });
        });
      } finally {
        MenuItem.find = origMenuFind;
        MenuItem.findById = origMenuFindById;
        Discount.find = origDiscFind;
        Discount.findOne = origDiscFindOne;
        Order.create = origOrderCreate;
      }
    });

    it("H6 & H7: rejects invalid calendar dates, far-future dates, formats midnight as 00:xx, and serves /api/config", async () => {
      const { parseBooking, getCafeDateTime } = require("../utils/sanitize");
      const { parseCafeDateTimeToUtc } = require("../services/bookingService");

      const feb31 = parseBooking({
        name: "Test User",
        phone: "+92 300 1234567",
        date: "2027-02-31",
        time: "18:00",
        guests: 2,
      });
      expect(feb31.error).toMatch(/valid reservation date/i);

      const month13 = parseBooking({
        name: "Test User",
        phone: "+92 300 1234567",
        date: "2026-13-45",
        time: "18:00",
        guests: 2,
      });
      expect(month13.error).toMatch(/valid reservation date/i);

      const farFuture = new Date(Date.now() + 150 * 24 * 3600000).toISOString().slice(0, 10);
      const tooFar = parseBooking({
        name: "Test User",
        phone: "+92 300 1234567",
        date: farFuture,
        time: "18:00",
        guests: 2,
      });
      expect(tooFar.error).toMatch(/days in advance/i);

      expect(() => parseCafeDateTimeToUtc("2027-02-31", "18:00")).toThrow();

      // 00:15 PKT (19:15 UTC previous day) must format as 00:15, never 24:15
      const justAfterMidnightUtc = new Date("2026-12-01T19:15:00.000Z");
      const pkt = getCafeDateTime(justAfterMidnightUtc);
      expect(pkt.currentTimeStr).toBe("00:15");

      const cfgRes = await request(app).get("/api/config");
      expect(cfgRes.status).toBe(200);
      expect(cfgRes.body.hours.weekday.lastBooking).toBe("22:30");
    });

    it("H10: POST /api/admin/session/renew renews session and sets X-Session-Expires", async () => {
      await withMockedDb(null, async () => {
        const res = await request(app)
          .post("/api/admin/session/renew")
          .set("Cookie", `sid=${validAdminToken}`)
          .set("X-Requested-With", "XMLHttpRequest");
        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.expiresTimestamp).toBeGreaterThan(Date.now());
        expect(res.headers["x-session-expires"]).toBeDefined();
      });
    });

    it("M4: POST /api/bookings/cancel and POST /api/orders/cancel allow verified customer cancellation", async () => {
      const origBookingFindOne = Booking.findOne;
      const origOrderFindOne = Order.findOne;
      try {
        await withMockedDb(null, async () => {
          const mockBooking = {
            bookingRef: "BK-2026-112233",
            name: "Hamza",
            phone: "+92 300 1112233",
            email: "hamza@example.com",
            date: "2026-12-20",
            time: "19:00",
            guests: 2,
            status: "pending",
            statusHistory: [],
            save: async () => true,
          };
          Booking.findOne = () => Promise.resolve(mockBooking);

          const bRes = await request(app)
            .post("/api/bookings/cancel")
            .send({ ref: "BK-2026-112233", phone: "03001112233" });
          expect(bRes.status).toBe(404); // phone mismatch

          const bResOk = await request(app)
            .post("/api/bookings/cancel")
            .send({ ref: "BK-2026-112233", phone: "+92-300-1112233" });
          expect(bResOk.status).toBe(200);
          expect(bResOk.body.booking.status).toBe("cancelled");

          const mockOrder = {
            orderNumber: "CB-2026-445566",
            orderType: "takeaway",
            customerPhone: "+92 300 1112233",
            customerEmail: "hamza@example.com",
            status: "pending",
            save: async () => true,
          };
          Order.findOne = () => Promise.resolve(mockOrder);

          const oResOk = await request(app)
            .post("/api/orders/cancel")
            .send({ orderNumber: "CB-2026-445566", email: "hamza@example.com" });
          expect(oResOk.status).toBe(200);
          expect(oResOk.body.order.status).toBe("cancelled");
        });
      } finally {
        Booking.findOne = origBookingFindOne;
        Order.findOne = origOrderFindOne;
      }
    });

    it("L4: POST /api/orders (with and without discount) and POST /api/bookings happy paths", async () => {
      const origMenuFind = MenuItem.find;
      const origDiscFind = Discount.find;
      const origOrderCreate = Order.create;
      const origBookingFind = Booking.find;
      const origBookingCreate = Booking.create;

      try {
        await withMockedDb(null, async () => {
          MenuItem.find = () => ({
            lean: () =>
              Promise.resolve([
                { _id: "507f1f77bcf86cd799439071", name: "Espresso", category: "Coffee", price: 400, isAvailable: true },
                { _id: "507f1f77bcf86cd799439072", name: "Kadak Chai", category: "Chai", price: 200, isAvailable: true },
              ]),
          });
          Order.create = async (doc) => ({ toObject: () => ({ ...doc, _id: "ord_1" }) });

          // Without discount
          Discount.find = () => ({ lean: () => Promise.resolve([]) });
          const noDisc = await request(app)
            .post("/api/orders")
            .send({
              customerName: "Ali Raza",
              customerPhone: "+92 300 5551122",
              items: [{ menuItemId: "507f1f77bcf86cd799439071", quantity: 2 }],
            });
          expect(noDisc.status).toBe(201);
          expect(noDisc.body.order.subtotal).toBe(800);
          expect(noDisc.body.order.discountAmount).toBe(0);
          expect(noDisc.body.order.totalAmount).toBe(800);

          // With 25% discount on Kadak Chai
          Discount.find = () => ({
            lean: () =>
              Promise.resolve([
                {
                  menuItemId: "507f1f77bcf86cd799439072",
                  discountPercentage: 25,
                  status: "active",
                  startDate: new Date(Date.now() - 3600000),
                  endDate: new Date(Date.now() + 3600000),
                },
              ]),
          });
          const withDisc = await request(app)
            .post("/api/orders")
            .send({
              customerName: "Sara Khan",
              customerPhone: "+92 300 5553344",
              items: [{ menuItemId: "507f1f77bcf86cd799439072", quantity: 2 }],
            });
          expect(withDisc.status).toBe(201);
          expect(withDisc.body.order.subtotal).toBe(400);
          expect(withDisc.body.order.discountAmount).toBe(100);
          expect(withDisc.body.order.totalAmount).toBe(300);

          // Booking happy path
          const tomorrow = new Date(Date.now() + 24 * 3600000).toISOString().slice(0, 10);
          Booking.find = () => ({ lean: () => Promise.resolve([]) });
          Booking.create = async (doc) => ({ toObject: () => ({ ...doc, _id: "bk_1" }) });
          const bookingRes = await request(app)
            .post("/api/bookings")
            .send({
              name: "Zoya Malik",
              phone: "+92 300 7778899",
              date: tomorrow,
              time: "18:00",
              guests: 3,
            });
          expect(bookingRes.status).toBe(201);
          expect(bookingRes.body.success).toBe(true);
          expect(bookingRes.body.booking.bookingRef).toMatch(/^BK-/);
        });
      } finally {
        MenuItem.find = origMenuFind;
        Discount.find = origDiscFind;
        Order.create = origOrderCreate;
        Booking.find = origBookingFind;
        Booking.create = origBookingCreate;
      }
    });

    it("Admin Panel Audit: updateBookingStatus auto-assigns bookingRef on legacy records & overview includes dbConnected", async () => {
      const { updateBookingStatus } = require("../services/bookingService");
      const { overview, invalidateOverviewCache } = require("../services/analyticsService");
      const origFindById = Booking.findById;
      const origOrderAgg = Order.aggregate;
      const origBookingAgg = Booking.aggregate;

      try {
        await withMockedDb(null, async () => {
          let saveCalls = 0;
          const fakeBooking = {
            _id: "507f1f77bcf86cd799439081",
            name: "Legacy Guest",
            status: "pending",
            bookingRef: undefined,
            statusHistory: [],
            save: async function () {
              saveCalls += 1;
              if (!this.bookingRef) throw new Error("Validation failed: Path 'bookingRef' is required.");
            },
            toObject: function () {
              return { ...this };
            },
          };
          Booking.findById = async () => fakeBooking;

          const updated = await updateBookingStatus("507f1f77bcf86cd799439081", "confirmed", "Welcome!");
          expect(updated.bookingRef).toMatch(/^BK-/);
          expect(updated.status).toBe("confirmed");
          expect(saveCalls).toBe(1);

          invalidateOverviewCache();
          Order.aggregate = async () => [{ total: 1, pending: 1 }];
          Booking.aggregate = async () => [{ total: 1, pending: 1 }];
          const ov = await overview();
          expect(ov.dbConnected).toBe(true);
          expect(ov.database?.connected).toBe(true);
        });
      } finally {
        invalidateOverviewCache();
        Booking.findById = origFindById;
        Order.aggregate = origOrderAgg;
        Booking.aggregate = origBookingAgg;
      }
    });
  });
});
