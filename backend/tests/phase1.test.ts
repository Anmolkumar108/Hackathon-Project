import crypto from "crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/config/prisma";
import { resetDatabase, seedTestCatalog } from "./testHelpers";

describe("Phase 1 Core MVP API (BE-01 to BE-06)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("GET /api/v1/health returns ok and connected db", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(res.body.data.db).toBe("connected");
    expect(typeof res.body.data.timestamp).toBe("string");
  });

  describe("Auth & Users & Addresses", () => {
    it("registers, logs in, rotates refresh tokens, detects reuse, and manages addresses", async () => {
      const reg = await request(app).post("/api/v1/auth/register").send({
        name: "Anirudh",
        email: "anirudh@example.com",
        password: "Password123",
      });
      expect(reg.status).toBe(201);
      expect(reg.body.success).toBe(true);
      expect(reg.body.data.user.email).toBe("anirudh@example.com");
      expect(reg.body.data.user.role).toBe("CUSTOMER");
      expect(reg.body.data.user.passwordHash).toBeUndefined();
      expect(reg.body.data.accessToken).toBeTruthy();
      expect(reg.body.data.refreshToken).toBeTruthy();

      // Duplicate email -> 409
      const dup = await request(app).post("/api/v1/auth/register").send({
        name: "Anirudh 2",
        email: "anirudh@example.com",
        password: "Password123",
      });
      expect(dup.status).toBe(409);
      expect(dup.body.success).toBe(false);
      expect(dup.body.errorCode).toBe("EMAIL_EXISTS");

      // Auth /me
      const me = await request(app)
        .get("/api/v1/auth/me")
        .set("Authorization", `Bearer ${reg.body.data.accessToken}`);
      expect(me.status).toBe(200);
      expect(me.body.data.user.name).toBe("Anirudh");

      // Refresh rotation
      const firstRefresh = reg.body.data.refreshToken;
      const refreshed = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken: firstRefresh });
      expect(refreshed.status).toBe(200);
      expect(refreshed.body.data.accessToken).toBeTruthy();
      expect(refreshed.body.data.refreshToken).not.toBe(firstRefresh);

      // Reuse detection on old refresh token -> 401 and revokes rotated token too
      const reuse = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken: firstRefresh });
      expect(reuse.status).toBe(401);

      const afterReuse = await request(app)
        .post("/api/v1/auth/refresh")
        .send({ refreshToken: refreshed.body.data.refreshToken });
      expect(afterReuse.status).toBe(401);

      // Login again
      const login = await request(app).post("/api/v1/auth/login").send({
        email: "anirudh@example.com",
        password: "Password123",
      });
      expect(login.status).toBe(200);
      const token = login.body.data.accessToken;

      // Update profile
      const patchProfile = await request(app)
        .patch("/api/v1/users/me")
        .set("Authorization", `Bearer ${token}`)
        .send({ name: "Anirudh K", phone: "+919999999999" });
      expect(patchProfile.status).toBe(200);
      expect(patchProfile.body.data.user.phone).toBe("+919999999999");

      // Addresses CRUD + default toggle
      const addr1 = await request(app)
        .post("/api/v1/users/me/addresses")
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "Anirudh",
          phone: "9999999999",
          line1: "123 MG Road",
          city: "Bengaluru",
          state: "KA",
          postalCode: "560001",
          country: "India",
        });
      expect(addr1.status).toBe(201);
      expect(addr1.body.data.address.isDefault).toBe(true);

      const addr2 = await request(app)
        .post("/api/v1/users/me/addresses")
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "Anirudh Office",
          phone: "9999999998",
          line1: "45 Residency Rd",
          city: "Bengaluru",
          state: "KA",
          postalCode: "560025",
          country: "India",
          isDefault: true,
        });
      expect(addr2.status).toBe(201);
      expect(addr2.body.data.address.isDefault).toBe(true);

      const listAddr = await request(app)
        .get("/api/v1/users/me/addresses")
        .set("Authorization", `Bearer ${token}`);
      expect(listAddr.status).toBe(200);
      expect(listAddr.body.data.addresses).toHaveLength(2);
      const oldAddr = listAddr.body.data.addresses.find(
        (a: { id: string }) => a.id === addr1.body.data.address.id
      );
      expect(oldAddr.isDefault).toBe(false);

      // Logout
      const logout = await request(app)
        .post("/api/v1/auth/logout")
        .send({ refreshToken: login.body.data.refreshToken });
      expect(logout.status).toBe(200);
      expect(logout.body.data.loggedOut).toBe(true);
    });
  });

  describe("Categories & Products", () => {
    it("supports category hierarchy, search, filters, sorting, and product detail", async () => {
      await seedTestCatalog();

      const cats = await request(app).get("/api/v1/categories");
      expect(cats.status).toBe(200);
      expect(cats.body.data.categories).toHaveLength(2);

      // Parent category filter includes child category products
      const byParent = await request(app).get(
        "/api/v1/products?category=electronics&sort=price_asc"
      );
      expect(byParent.status).toBe(200);
      expect(byParent.body.data.items).toHaveLength(2);
      expect(byParent.body.data.items[0].priceCents).toBe(50000);
      expect(byParent.body.data.items[1].priceCents).toBe(120000);

      // Search + featured
      const searched = await request(app).get("/api/v1/products?search=AeroPulse&featured=true");
      expect(searched.status).toBe(200);
      expect(searched.body.data.items).toHaveLength(1);
      expect(searched.body.data.items[0].slug).toBe("aeropulse-headphones");

      // Product detail
      const detail = await request(app).get("/api/v1/products/aeropulse-headphones");
      expect(detail.status).toBe(200);
      expect(detail.body.data.product.specs).toEqual({ Battery: "40h" });
      expect(Array.isArray(detail.body.data.product.recentReviews)).toBe(true);
    });
  });

  describe("Cart, Atomic Orders, Payments & Cancellation", () => {
    async function setupCustomerAndCart() {
      const { headphones, laptop } = await seedTestCatalog();
      const reg = await request(app).post("/api/v1/auth/register").send({
        name: "Buyer",
        email: "buyer@example.com",
        password: "Password123",
      });
      const token = reg.body.data.accessToken as string;

      const addrRes = await request(app)
        .post("/api/v1/users/me/addresses")
        .set("Authorization", `Bearer ${token}`)
        .send({
          fullName: "Buyer",
          phone: "9998887776",
          line1: "10 Park Street",
          city: "Kolkata",
          state: "WB",
          postalCode: "700016",
          country: "India",
        });

      return { token, addressId: addrRes.body.data.address.id as string, headphones, laptop };
    }

    it("enforces stock limits in cart and computes server-side cents totals", async () => {
      const { token, headphones } = await setupCustomerAndCart();

      // Exceeding stock -> 409
      const over = await request(app)
        .post("/api/v1/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({ productId: headphones.id, quantity: 6 });
      expect(over.status).toBe(409);
      expect(over.body.errorCode).toBe("INSUFFICIENT_STOCK");

      // Add 1 (50000 cents < 99900 free shipping threshold -> shipping 9900)
      const added = await request(app)
        .post("/api/v1/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({ productId: headphones.id, quantity: 1 });
      expect(added.status).toBe(201);
      expect(added.body.data.summary.subtotalCents).toBe(50000);
      expect(added.body.data.summary.taxCents).toBe(9000);
      expect(added.body.data.summary.shippingCents).toBe(9900);
      expect(added.body.data.summary.freeShippingRemainingCents).toBe(49900);
      expect(added.body.data.summary.totalCents).toBe(68900);

      // Update quantity to 2 (100000 cents >= 99900 -> free shipping 0)
      const itemId = added.body.data.items[0].id;
      const updated = await request(app)
        .patch(`/api/v1/cart/items/${itemId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({ quantity: 2 });
      expect(updated.status).toBe(200);
      expect(updated.body.data.summary.subtotalCents).toBe(100000);
      expect(updated.body.data.summary.shippingCents).toBe(0);
      expect(updated.body.data.summary.freeShippingRemainingCents).toBe(0);
    });

    it("places COD order atomically, decrements stock, clears cart, and restores stock on cancel", async () => {
      const { token, addressId, headphones } = await setupCustomerAndCart();

      await request(app)
        .post("/api/v1/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({ productId: headphones.id, quantity: 3 });

      const orderRes = await request(app)
        .post("/api/v1/orders")
        .set("Authorization", `Bearer ${token}`)
        .send({ addressId, paymentMethod: "COD" });

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data.order.status).toBe("CONFIRMED");
      expect(orderRes.body.data.order.paymentMethod).toBe("COD");
      expect(orderRes.body.data.order.items).toHaveLength(1);
      expect(orderRes.body.data.payment.provider).toBe("COD");

      // Stock decremented 5 -> 2
      const prodAfterOrder = await prisma.product.findUnique({ where: { id: headphones.id } });
      expect(prodAfterOrder?.stock).toBe(2);

      // Cart cleared
      const cartAfter = await request(app)
        .get("/api/v1/cart")
        .set("Authorization", `Bearer ${token}`);
      expect(cartAfter.body.data.items).toHaveLength(0);

      // Cancel order -> restores stock 2 -> 5
      const cancelRes = await request(app)
        .post(`/api/v1/orders/${orderRes.body.data.order.id}/cancel`)
        .set("Authorization", `Bearer ${token}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.order.status).toBe("CANCELLED");

      const prodAfterCancel = await prisma.product.findUnique({ where: { id: headphones.id } });
      expect(prodAfterCancel?.stock).toBe(5);

      // Double cancel -> 409
      const secondCancel = await request(app)
        .post(`/api/v1/orders/${orderRes.body.data.order.id}/cancel`)
        .set("Authorization", `Bearer ${token}`);
      expect(secondCancel.status).toBe(409);
    });

    it("supports ONLINE payment intent, idempotent confirm, and HMAC-verified webhook", async () => {
      const { token, addressId, laptop } = await setupCustomerAndCart();

      await request(app)
        .post("/api/v1/cart/items")
        .set("Authorization", `Bearer ${token}`)
        .send({ productId: laptop.id, quantity: 1 });

      const orderRes = await request(app)
        .post("/api/v1/orders")
        .set("Authorization", `Bearer ${token}`)
        .send({ addressId, paymentMethod: "ONLINE" });

      expect(orderRes.status).toBe(201);
      expect(orderRes.body.data.order.status).toBe("PENDING");
      expect(orderRes.body.data.order.paymentStatus).toBe("PENDING");
      const orderId = orderRes.body.data.order.id;

      // Create / fetch payment intent
      const intentRes = await request(app)
        .post("/api/v1/payments/intent")
        .set("Authorization", `Bearer ${token}`)
        .send({ orderId });
      expect(intentRes.status).toBe(201);
      const paymentIntentId = intentRes.body.data.paymentIntentId;
      expect(paymentIntentId).toMatch(/^pi_/);

      // Webhook with invalid signature -> 401
      const badWebhook = await request(app)
        .post("/api/v1/payments/webhook")
        .set("x-webhook-signature", "bad-signature")
        .send({ paymentIntentId, event: "payment.succeeded" });
      expect(badWebhook.status).toBe(401);

      // Webhook with valid HMAC signature -> 200
      const payloadStr = JSON.stringify({ paymentIntentId, event: "payment.succeeded" });
      const sig = crypto
        .createHmac("sha256", process.env.WEBHOOK_SECRET!)
        .update(payloadStr)
        .digest("hex");

      const goodWebhook = await request(app)
        .post("/api/v1/payments/webhook")
        .set("Content-Type", "application/json")
        .set("x-webhook-signature", sig)
        .send(payloadStr);
      expect(goodWebhook.status).toBe(200);
      expect(goodWebhook.body.data.order.paymentStatus).toBe("PAID");
      expect(goodWebhook.body.data.order.status).toBe("CONFIRMED");

      // Idempotent confirm after already succeeded -> 200
      const confirmAgain = await request(app)
        .post("/api/v1/payments/confirm")
        .set("Authorization", `Bearer ${token}`)
        .send({ paymentIntentId, simulateSuccess: true });
      expect(confirmAgain.status).toBe(200);
      expect(confirmAgain.body.data.payment.status).toBe("SUCCEEDED");
    });
  });
});