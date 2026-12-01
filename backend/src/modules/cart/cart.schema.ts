import { z } from "zod";

export const addCartItemSchema = z.object({
  productId: z.string().min(1, "productId is required"),
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(100),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1, "Quantity must be at least 1").max(100),
});

export const cartItemIdParamSchema = z.object({
  itemId: z.string().min(1),
});