import { Router } from "express";
import { requireAuth, requireRole } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendPaginated, sendSuccess } from "../../common/utils/response";
import {
  adminListOrdersQuerySchema,
  createCategorySchema,
  createCouponSchema,
  createProductSchema,
  idParamSchema,
  updateCategorySchema,
  updateCouponSchema,
  updateOrderStatusSchema,
  updateProductSchema,
} from "./admin.schema";
import * as adminService from "./admin.service";

const router = Router();
router.use(requireAuth, requireRole("ADMIN"));

router.get(
  "/analytics",
  asyncHandler(async (_req, res) => {
    const result = await adminService.getAnalytics();
    sendSuccess(res, result);
  })
);

router.post(
  "/categories",
  validate({ body: createCategorySchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.createCategory(req.body);
    sendSuccess(res, result, "Category created", 201);
  })
);

router.patch(
  "/categories/:id",
  validate({ params: idParamSchema, body: updateCategorySchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.updateCategory(req.params.id as string, req.body);
    sendSuccess(res, result, "Category updated");
  })
);

router.delete(
  "/categories/:id",
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.deleteCategory(req.params.id as string);
    sendSuccess(res, result, "Category deleted");
  })
);

router.post(
  "/products",
  validate({ body: createProductSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.createProduct(req.body);
    sendSuccess(res, result, "Product created", 201);
  })
);

router.patch(
  "/products/:id",
  validate({ params: idParamSchema, body: updateProductSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.updateProduct(req.params.id as string, req.body);
    sendSuccess(res, result, "Product updated");
  })
);

router.delete(
  "/products/:id",
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.deleteProduct(req.params.id as string);
    sendSuccess(res, result, "Product deleted");
  })
);

router.get(
  "/orders",
  validate({ query: adminListOrdersQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as {
      page: number;
      limit: number;
      status?: string;
    };
    const { items, pagination } = await adminService.listAllOrders(query);
    sendPaginated(res, items, pagination);
  })
);

router.patch(
  "/orders/:id/status",
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.updateOrderStatus(
      req.params.id as string,
      req.body.status
    );
    sendSuccess(res, result, "Order status updated");
  })
);

router.get(
  "/coupons",
  asyncHandler(async (_req, res) => {
    const result = await adminService.listCoupons();
    sendSuccess(res, result);
  })
);

router.post(
  "/coupons",
  validate({ body: createCouponSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.createCoupon(req.body);
    sendSuccess(res, result, "Coupon created", 201);
  })
);

router.patch(
  "/coupons/:id",
  validate({ params: idParamSchema, body: updateCouponSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.updateCoupon(req.params.id as string, req.body);
    sendSuccess(res, result, "Coupon updated");
  })
);

router.delete(
  "/coupons/:id",
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await adminService.deleteCoupon(req.params.id as string);
    sendSuccess(res, result, "Coupon deleted");
  })
);

export default router;