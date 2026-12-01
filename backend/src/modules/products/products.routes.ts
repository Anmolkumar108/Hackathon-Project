import { Router } from "express";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendPaginated, sendSuccess } from "../../common/utils/response";
import { listProductsQuerySchema, productSlugParamSchema } from "./products.schema";
import * as productsService from "./products.service";

const router = Router();

router.get(
  "/",
  validate({ query: listProductsQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as productsService.ListProductsFilter;
    const { items, pagination } = await productsService.listProducts(query);
    sendPaginated(res, items, pagination);
  })
);

router.get(
  "/:slug",
  validate({ params: productSlugParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await productsService.getProductBySlug(req.params.slug as string);
    sendSuccess(res, result);
  })
);

export default router;