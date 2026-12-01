import { env } from "../../config/env";

export interface PriceSummary {
  subtotalCents: number;
  discountCents: number;
  taxCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingRemainingCents: number;
}

export function calculateOrderTotals(
  subtotalCents: number,
  discountCents = 0
): PriceSummary {
  const safeSubtotal = Math.max(0, Math.round(subtotalCents));
  const safeDiscount = Math.min(safeSubtotal, Math.max(0, Math.round(discountCents)));
  const taxableCents = Math.max(0, safeSubtotal - safeDiscount);
  const taxCents = Math.round((taxableCents * env.TAX_RATE_BPS) / 10000);

  const threshold = env.FREE_SHIPPING_THRESHOLD_CENTS;
  const shippingCents =
    safeSubtotal === 0 || safeSubtotal >= threshold ? 0 : env.FLAT_SHIPPING_CENTS;
  const freeShippingRemainingCents =
    safeSubtotal === 0 ? threshold : Math.max(0, threshold - safeSubtotal);

  const totalCents = taxableCents + taxCents + shippingCents;

  return {
    subtotalCents: safeSubtotal,
    discountCents: safeDiscount,
    taxCents,
    shippingCents,
    totalCents,
    freeShippingRemainingCents,
  };
}