import crypto from "crypto";
import { prisma } from "../../config/prisma";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/AppError";
import {
  computeCouponDiscountCents,
  validateCouponEligibility,
} from "../../common/utils/couponHelper";
import { buildPaginationMeta, getPagination } from "../../common/utils/pagination";
import { calculateOrderTotals } from "../../common/utils/priceCalculator";
import { serializeOrder, serializePayment } from "../../common/utils/serializers";

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ORD-${year}-${suffix}`;
}

function generateIntentId(): string {
  return `pi_${crypto.randomUUID().replace(/-/g, "")}`;
}

function parseFirstImage(imagesJson: string): string | null {
  try {
    const parsed = JSON.parse(imagesJson) as string[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : null;
  } catch {
    return null;
  }
}

export async function createOrder(
  userId: string,
  input: { addressId: string; paymentMethod: "COD" | "ONLINE"; couponCode?: string }
) {
  const result = await prisma.$transaction(async (tx) => {
    const address = await tx.address.findUnique({ where: { id: input.addressId } });
    if (!address) {
      throw new NotFoundError("Shipping address not found", "ADDRESS_NOT_FOUND");
    }
    if (address.userId !== userId) {
      throw new ForbiddenError("You do not have access to this address", "FORBIDDEN");
    }

    const cartItems = await tx.cartItem.findMany({
      where: { userId },
      orderBy: { productId: "asc" },
      include: { product: true },
    });

    if (cartItems.length === 0) {
      throw new BadRequestError("Your cart is empty", "CART_EMPTY");
    }

    let subtotalCents = 0;
    const orderItemsData: Array<{
      productId: string;
      productTitleSnapshot: string;
      productImageSnapshot: string | null;
      unitPriceCents: number;
      quantity: number;
      lineTotalCents: number;
    }> = [];

    for (const item of cartItems) {
      if (!item.product.isActive) {
        throw new ConflictError(
          `Product "${item.product.title}" is no longer available`,
          "PRODUCT_UNAVAILABLE"
        );
      }

      const decremented = await tx.product.updateMany({
        where: {
          id: item.productId,
          isActive: true,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (decremented.count !== 1) {
        throw new ConflictError(
          `Insufficient stock for "${item.product.title}"`,
          "INSUFFICIENT_STOCK"
        );
      }

      const lineTotalCents = item.product.priceCents * item.quantity;
      subtotalCents += lineTotalCents;

      orderItemsData.push({
        productId: item.productId,
        productTitleSnapshot: item.product.title,
        productImageSnapshot: parseFirstImage(item.product.imagesJson),
        unitPriceCents: item.product.priceCents,
        quantity: item.quantity,
        lineTotalCents,
      });
    }

    let discountCents = 0;
    let appliedCouponCode: string | null = null;

    if (input.couponCode) {
      const normalizedCode = input.couponCode.trim().toUpperCase();
      const coupon = await tx.coupon.findUnique({ where: { code: normalizedCode } });
      const validCoupon = validateCouponEligibility(coupon, subtotalCents);
      discountCents = computeCouponDiscountCents(validCoupon, subtotalCents);

      if (validCoupon.usageLimit !== null) {
        const couponUpdate = await tx.coupon.updateMany({
          where: {
            id: validCoupon.id,
            usedCount: { lt: validCoupon.usageLimit },
          },
          data: { usedCount: { increment: 1 } },
        });
        if (couponUpdate.count !== 1) {
          throw new ConflictError("Coupon usage limit reached", "COUPON_LIMIT_REACHED");
        }
      } else {
        await tx.coupon.update({
          where: { id: validCoupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      appliedCouponCode = validCoupon.code;
    }

    const totals = calculateOrderTotals(subtotalCents, discountCents);

    const shippingSnapshot = {
      fullName: address.fullName,
      phone: address.phone,
      line1: address.line1,
      line2: address.line2 ?? null,
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
      country: address.country,
    };

    const isCod = input.paymentMethod === "COD";
    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber(),
        userId,
        status: isCod ? "CONFIRMED" : "PENDING",
        paymentMethod: input.paymentMethod,
        paymentStatus: "PENDING",
        subtotalCents: totals.subtotalCents,
        discountCents: totals.discountCents,
        taxCents: totals.taxCents,
        shippingCents: totals.shippingCents,
        totalCents: totals.totalCents,
        couponCode: appliedCouponCode,
        shippingAddressJson: JSON.stringify(shippingSnapshot),
        items: {
          create: orderItemsData,
        },
        payment: {
          create: {
            provider: isCod ? "COD" : "MOCK_GATEWAY",
            providerIntentId: isCod ? null : generateIntentId(),
            amountCents: totals.totalCents,
            status: "PENDING",
          },
        },
      },
      include: {
        items: true,
        payment: true,
      },
    });

    await tx.cartItem.deleteMany({ where: { userId } });

    return order;
  });

  return {
    order: serializeOrder(result),
    payment: serializePayment(result.payment),
  };
}

export async function listUserOrders(
  userId: string,
  filter: { page: number; limit: number; status?: string }
) {
  const { page, limit, skip, take } = getPagination(filter.page, filter.limit);
  const where = {
    userId,
    ...(filter.status ? { status: filter.status } : {}),
  };

  const [totalItems, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        items: true,
        payment: true,
      },
    }),
  ]);

  return {
    items: orders.map(serializeOrder),
    pagination: buildPaginationMeta(page, limit, totalItems),
  };
}

export async function getOrderById(userId: string, role: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payment: true,
    },
  });

  if (!order) {
    throw new NotFoundError("Order not found", "ORDER_NOT_FOUND");
  }
  if (order.userId !== userId && role !== "ADMIN") {
    throw new ForbiddenError("You do not have access to this order", "FORBIDDEN");
  }

  return { order: serializeOrder(order) };
}

export async function cancelOrder(userId: string, role: string, orderId: string) {
  const cancelledOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true },
    });

    if (!order) {
      throw new NotFoundError("Order not found", "ORDER_NOT_FOUND");
    }
    if (order.userId !== userId && role !== "ADMIN") {
      throw new ForbiddenError("You do not have access to this order", "FORBIDDEN");
    }
    if (order.status !== "PENDING" && order.status !== "CONFIRMED") {
      throw new ConflictError(
        `Order in status ${order.status} cannot be cancelled`,
        "ORDER_NOT_CANCELLABLE"
      );
    }

    const updated = await tx.order.updateMany({
      where: {
        id: orderId,
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      data: {
        status: "CANCELLED",
        ...(order.paymentStatus === "PAID" ? { paymentStatus: "REFUNDED" } : {}),
      },
    });

    if (updated.count !== 1) {
      throw new ConflictError("Order could not be cancelled", "ORDER_NOT_CANCELLABLE");
    }

    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }

    return tx.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { items: true, payment: true },
    });
  });

  return { order: serializeOrder(cancelledOrder) };
}