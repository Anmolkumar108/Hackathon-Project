import { z } from "zod";

export const productReviewsParamSchema = z.object({
  productId: z.string().min(1),
});

export const reviewItemParamSchema = z.object({
  productId: z.string().min(1),
  reviewId: z.string().min(1),
});

export const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z.string().trim().min(3, "Comment must be at least 3 characters").max(2000),
});