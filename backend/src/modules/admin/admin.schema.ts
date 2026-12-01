import { z } from "zod";

export const idParamSchema = z.object({
  id: z.string().min(1),
});

export const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().url().nullable().optional(),
  parentId: z.string().min(1).nullable().optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export const createProductSchema = z.object({
  title: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(220).optional(),
  description: z.string().trim().min(5).max(5000),
  sku: z.string().trim().min(2).max(60),
  priceCents: z.number().int().positive(),
  compareAtPriceCents: z.number().int().positive().nullable().optional(),
  stock: z.number().int().min(0),
  images: z.array(z.string().min(1)).default([]),
  specs: z.record(z.string()).nullable().optional(),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
  categoryId: z.string().min(1),
});

export const updateProductSchema = createProductSchema.partial();

export const adminListOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z
    .enum(["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "CONFIRMED",
    "PACKED",
    "SHIPPED",
    "DELIVERED",
    "CANCELLED",
  ]),
});

export const createCouponSchema = z
  .object({
    code: z.string().trim().min(2).max(40).transform((s) => s.toUpperCase()),
    discountType: z.enum(["PERCENT", "FIXED"]),
    discountValue: z.number().int().positive(),
    minOrderCents: z.number().int().min(0).default(0),
    maxDiscountCents: z.number().int().positive().nullable().optional(),
    usageLimit: z.number().int().positive().nullable().optional(),
    expiresAt: z.coerce.date(),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => data.discountType !== "PERCENT" || data.discountValue <= 100,
    { message: "Percentage discount cannot exceed 100", path: ["discountValue"] }
  );

export const updateCouponSchema = z.object({
  discountType: z.enum(["PERCENT", "FIXED"]).optional(),
  discountValue: z.number().int().positive().optional(),
  minOrderCents: z.number().int().min(0).optional(),
  maxDiscountCents: z.number().int().positive().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  expiresAt: z.coerce.date().optional(),
  isActive: z.boolean().optional(),
});