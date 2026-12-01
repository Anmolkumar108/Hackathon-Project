import { Router } from "express";
import { prisma } from "../../config/prisma";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import {
  computeCouponDiscountCents,
  validateCouponEligibility,
} from "../../common/utils/couponHelper";
import { calculateOrderTotals } from "../../common/utils/priceCalculator";
import { sendSuccess } from "../../common/utils/response";
import { validateCouponSchema } from "./coupons.schema";

const router = Router();
router.use(requireAuth);

router.post(
  "/validate",
  validate({ body: validateCouponSchema }),
  asyncHandler(async (req, res) => {
    const code = (req.body.code as string).trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({ where: { code } });

    const cartItems = await prisma.cartItem.findMany({
      where: { userId: req.user!.id },
      include: { product: true },
    });

    const subtotalCents = cartItems
      .filter((item) => item.product.isActive)
      .reduce((sum, item) => sum + item.product.priceCents * item.quantity, 0);

    const validCoupon = validateCouponEligibility(coupon, subtotalCents);
    const discountCents = computeCouponDiscountCents(validCoupon, subtotalCents);
    const summary = calculateOrderTotals(subtotalCents, discountCents);

    sendSuccess(res, {
      valid: true,
      code: validCoupon.code,
      discountType: validCoupon.discountType,
      discountValue: validCoupon.discountValue,
      discountCents,
      summary,
    });
  })
);

export default router;