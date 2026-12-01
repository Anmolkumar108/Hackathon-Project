import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendPaginated, sendSuccess } from "../../common/utils/response";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
} from "./orders.schema";
import * as ordersService from "./orders.service";

const router = Router();
router.use(requireAuth);

router.post(
  "/",
  validate({ body: createOrderSchema }),
  asyncHandler(async (req, res) => {
    const result = await ordersService.createOrder(req.user!.id, req.body);
    sendSuccess(res, result, "Order placed successfully", 201);
  })
);

router.get(
  "/",
  validate({ query: listOrdersQuerySchema }),
  asyncHandler(async (req, res) => {
    const query = req.query as unknown as {
      page: number;
      limit: number;
      status?: string;
    };
    const { items, pagination } = await ordersService.listUserOrders(req.user!.id, query);
    sendPaginated(res, items, pagination);
  })
);

router.get(
  "/:id",
  validate({ params: orderIdParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await ordersService.getOrderById(
      req.user!.id,
      req.user!.role,
      req.params.id as string
    );
    sendSuccess(res, result);
  })
);

router.post(
  "/:id/cancel",
  validate({ params: orderIdParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await ordersService.cancelOrder(
      req.user!.id,
      req.user!.role,
      req.params.id as string
    );
    sendSuccess(res, result, "Order cancelled");
  })
);

export default router;