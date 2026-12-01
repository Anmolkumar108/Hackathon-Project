import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../src/app";
import { prisma } from "../src/config/prisma";
import { createTestAdmin, resetDatabase, seedTestCatalog } from "./testHelpers";

describe("Phase 2 Pro Features API (BE-07 to BE-10)", () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function loginAsAdmin() {
    const admin = await createTestAdmin();
    const res = await request(app).post("/api/v1/auth/login").send({
      email: admin.email,
      password: "Admin123!",
    });
    return res.body.data.accessToken as string;
  }

  async function registerCustomer(email = "cust@example.com") {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Customer User",
      email,
      password: "Password123",
    });
    return {
      token: res.body.data.accessToken as string,
      userId: res.body.data.user.id as string,
    };
  }

  it("Coupons: validates coupon on cart and applies discount in atomic checkout", async () => {
    const { laptop } = await seedTestCatalog();
    const adminToken = await loginAsAdmin();
    const { token: custToken } = await registerCustomer();

    const couponRes = await request(app)
      .post("/api/v1/admin/coupons")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        code: "welcome15",
        discountType: "PERCENT",
        discountValue: 15,
        minOrderCents: 100000,
        maxDiscountCents: 20000,
        usageLimit: 10,
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(couponRes.status).toBe(201);
    expect(couponRes.body.data.coupon.code).toBe("WELCOME15");

    await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${custToken}`)
      .send({ productId: laptop.id, quantity: 1 });

    const valRes = await request(app)
      .post("/api/v1/coupons/validate")
      .set("Authorization", `Bearer ${custToken}`)
      .send({ code: "WELCOME15" });
    expect(valRes.status).toBe(200);
    expect(valRes.body.data.valid).toBe(true);
    expect(valRes.body.data.discountCents).toBe(18000);

    const addrRes = await request(app)
      .post("/api/v1/users/me/addresses")
      .set("Authorization", `Bearer ${custToken}`)
      .send({
        fullName: "Cust",
        phone: "9998887776",
        line1: "1 Main St",
        city: "Mumbai",
        state: "MH",
        postalCode: "400001",
        country: "India",
      });

    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${custToken}`)
      .send({
        addressId: addrRes.body.data.address.id,
        paymentMethod: "COD",
        couponCode: "WELCOME15",
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.data.order.discountCents).toBe(18000);
    expect(orderRes.body.data.order.couponCode).toBe("WELCOME15");

    const updatedCoupon = await prisma.coupon.findUnique({ where: { code: "WELCOME15" } });
    expect(updatedCoupon?.usedCount).toBe(1);
  });

  it("Wishlist: toggles add/list/remove idempotently", async () => {
    const { headphones } = await seedTestCatalog();
    const { token } = await registerCustomer();

    const add1 = await request(app)
      .post(`/api/v1/wishlist/${headphones.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(add1.status).toBe(201);
    expect(add1.body.data.wishlisted).toBe(true);

    const list = await request(app)
      .get("/api/v1/wishlist")
      .set("Authorization", `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.items).toHaveLength(1);
    expect(list.body.data.items[0].product.id).toBe(headphones.id);

    const del = await request(app)
      .delete(`/api/v1/wishlist/${headphones.id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(del.status).toBe(200);
    expect(del.body.data.wishlisted).toBe(false);
  });

  it("Reviews: checks verified purchase, recalculates product rating, and enforces delete permissions", async () => {
    const { headphones } = await seedTestCatalog();
    const adminToken = await loginAsAdmin();
    const { token: cust1Token } = await registerCustomer("c1@example.com");
    const { token: cust2Token } = await registerCustomer("c2@example.com");

    const addrRes = await request(app)
      .post("/api/v1/users/me/addresses")
      .set("Authorization", `Bearer ${cust1Token}`)
      .send({
        fullName: "Cust 1",
        phone: "9998887771",
        line1: "1 Main St",
        city: "Delhi",
        state: "DL",
        postalCode: "110001",
        country: "India",
      });

    await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${cust1Token}`)
      .send({ productId: headphones.id, quantity: 1 });

    const orderRes = await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${cust1Token}`)
      .send({ addressId: addrRes.body.data.address.id, paymentMethod: "COD" });

    const deliverRes = await request(app)
      .patch(`/api/v1/admin/orders/${orderRes.body.data.order.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: "DELIVERED" });
    expect(deliverRes.status).toBe(200);
    expect(deliverRes.body.data.order.paymentStatus).toBe("PAID");

    const rev1 = await request(app)
      .post(`/api/v1/products/${headphones.id}/reviews`)
      .set("Authorization", `Bearer ${cust1Token}`)
      .send({ rating: 5, title: "Awesome", comment: "Crystal clear ANC!" });
    expect(rev1.status).toBe(201);
    expect(rev1.body.data.review.isVerifiedPurchase).toBe(true);

    const rev2 = await request(app)
      .post(`/api/v1/products/${headphones.id}/reviews`)
      .set("Authorization", `Bearer ${cust2Token}`)
      .send({ rating: 3, comment: "Good sound overall." });
    expect(rev2.status).toBe(201);
    expect(rev2.body.data.review.isVerifiedPurchase).toBe(false);

    const prod = await prisma.product.findUnique({ where: { id: headphones.id } });
    expect(prod?.averageRating).toBe(4);
    expect(prod?.reviewCount).toBe(2);

    const forbidDel = await request(app)
      .delete(`/api/v1/products/${headphones.id}/reviews/${rev1.body.data.review.id}`)
      .set("Authorization", `Bearer ${cust2Token}`);
    expect(forbidDel.status).toBe(403);

    const delOwn = await request(app)
      .delete(`/api/v1/products/${headphones.id}/reviews/${rev1.body.data.review.id}`)
      .set("Authorization", `Bearer ${cust1Token}`);
    expect(delOwn.status).toBe(200);

    const prodAfter = await prisma.product.findUnique({ where: { id: headphones.id } });
    expect(prodAfter?.averageRating).toBe(3);
    expect(prodAfter?.reviewCount).toBe(1);
  });

  it("Admin: enforces RBAC, CRUD for categories/products/coupons, and returns analytics", async () => {
    const { headphones } = await seedTestCatalog();
    const adminToken = await loginAsAdmin();
    const { token: custToken } = await registerCustomer();

    const forbidden = await request(app)
      .get("/api/v1/admin/analytics")
      .set("Authorization", `Bearer ${custToken}`);
    expect(forbidden.status).toBe(403);

    const catRes = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Wearables" });
    expect(catRes.status).toBe(201);

    const prodRes = await request(app)
      .post("/api/v1/admin/products")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        title: "Smart Ring",
        description: "Sleep and fitness tracker ring",
        sku: "SF-WRB-001",
        priceCents: 199900,
        stock: 3,
        images: ["https://example.com/ring.jpg"],
        categoryId: catRes.body.data.category.id,
      });
    expect(prodRes.status).toBe(201);

    const addrRes = await request(app)
      .post("/api/v1/users/me/addresses")
      .set("Authorization", `Bearer ${custToken}`)
      .send({
        fullName: "Cust",
        phone: "9998887772",
        line1: "22 MG Rd",
        city: "Pune",
        state: "MH",
        postalCode: "411001",
        country: "India",
      });

    await request(app)
      .post("/api/v1/cart/items")
      .set("Authorization", `Bearer ${custToken}`)
      .send({ productId: headphones.id, quantity: 2 });

    await request(app)
      .post("/api/v1/orders")
      .set("Authorization", `Bearer ${custToken}`)
      .send({ addressId: addrRes.body.data.address.id, paymentMethod: "COD" });

    const analytics = await request(app)
      .get("/api/v1/admin/analytics")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.totalOrders).toBe(1);
    expect(analytics.body.data.totalRevenueCents).toBeGreaterThan(0);
    expect(analytics.body.data.ordersByStatus.CONFIRMED).toBe(1);
    expect(analytics.body.data.lowStockProducts.length).toBeGreaterThanOrEqual(2);
    expect(analytics.body.data.topProducts[0].productId).toBe(headphones.id);
    expect(analytics.body.data.topProducts[0].totalQuantitySold).toBe(2);
  });
});