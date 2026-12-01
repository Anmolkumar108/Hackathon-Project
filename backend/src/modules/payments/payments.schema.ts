import { z } from "zod";

export const createPaymentIntentSchema = z.object({
  orderId: z.string().min(1, "orderId is required"),
});

export const confirmPaymentSchema = z.object({
  paymentIntentId: z.string().min(1, "paymentIntentId is required"),
  simulateSuccess: z.boolean(),
});

export const paymentWebhookSchema = z.object({
  paymentIntentId: z.string().min(1),
  event: z.enum(["payment.succeeded", "payment.failed"]),
  eventId: z.string().optional(),
});