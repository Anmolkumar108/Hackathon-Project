import { z } from "zod";

export const createOrderSchema = z.object({
  addressId: z.string().min(1, "addressId is required"),
  paymentMethod: z.enum(["COD", "ONLINE"]),
  couponCode: z.string().trim().min(1).max(40).optional(),
});

export const listOrdersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  status: z
    .enum(["PENDING", "CONFIRMED", "PACKED", "SHIPPED", "DELIVERED", "CANCELLED"])
    .optional(),
});

export const orderIdParamSchema = z.object({
  id: z.string().min(1),
});