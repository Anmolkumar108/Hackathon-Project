import { z } from "zod";

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, "Coupon code is required").max(40),
});