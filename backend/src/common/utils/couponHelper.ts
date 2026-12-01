import { Coupon } from "@prisma/client";
import { BadRequestError } from "../errors/AppError";

export function validateCouponEligibility(coupon: Coupon | null, subtotalCents: number): Coupon {
  if (!coupon || !coupon.isActive) {
    throw new BadRequestError("Invalid or inactive coupon code", "INVALID_COUPON");
  }
  if (coupon.expiresAt <= new Date()) {
    throw new BadRequestError("Coupon code has expired", "COUPON_EXPIRED");
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    throw new BadRequestError("Coupon usage limit reached", "COUPON_LIMIT_REACHED");
  }
  if (subtotalCents < coupon.minOrderCents) {
    throw new BadRequestError(
      `Minimum order amount of ${coupon.minOrderCents} cents required for this coupon`,
      "COUPON_MIN_ORDER_NOT_MET"
    );
  }
  return coupon;
}

export function computeCouponDiscountCents(coupon: Coupon, subtotalCents: number): number {
  let discount = 0;
  if (coupon.discountType === "PERCENT") {
    discount = Math.round((subtotalCents * coupon.discountValue) / 100);
    if (coupon.maxDiscountCents !== null) {
      discount = Math.min(discount, coupon.maxDiscountCents);
    }
  } else {
    discount = coupon.discountValue;
  }
  return Math.max(0, Math.min(subtotalCents, discount));
}