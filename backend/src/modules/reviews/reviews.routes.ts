import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendPaginated, sendSuccess } from "../../common/utils/response";
import {
  createReviewSchema,
  listReviewsQuerySchema,
  productReviewsParamSchema,
  reviewItemParamSchema,
} from "./reviews.schema";
import * as reviewsService from "./reviews.service";

const router = Router({ mergeParams: true });

router.get(
  "/",
  validate({ params: productReviewsParamSchema, query: listReviewsQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as { page: number; limit: number };
    const { items, pagination } = await reviewsService.listProductReviews(
      req.params.productId as string,
      query.page,
      query.limit
    );
    sendPaginated(res, items, pagination);
  })
);

router.post(
  "/",
  requireAuth,
  validate({ params: productReviewsParamSchema, body: createReviewSchema }),
  asyncHandler(async (req, res) => {
    const result = await reviewsService.createProductReview(
      req.user!.id,
      req.params.productId as string,
      req.body
    );
    sendSuccess(res, result, "Review submitted", 201);
  })
);

router.delete(
  "/:reviewId",
  requireAuth,
  validate({ params: reviewItemParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await reviewsService.deleteProductReview(
      req.user!.id,
      req.user!.role,
      req.params.productId as string,
      req.params.reviewId as string
    );
    sendSuccess(res, result, "Review deleted");
  })
);

export default router;