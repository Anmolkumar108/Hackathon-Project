import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";
import {
  addCartItemSchema,
  cartItemIdParamSchema,
  updateCartItemSchema,
} from "./cart.schema";
import * as cartService from "./cart.service";

const router = Router();
router.use(requireAuth);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const result = await cartService.getCartPayload(req.user!.id);
    sendSuccess(res, result);
  })
);

router.post(
  "/items",
  validate({ body: addCartItemSchema }),
  asyncHandler(async (req, res) => {
    const result = await cartService.addCartItem(req.user!.id, req.body);
    sendSuccess(res, result, "Item added to cart", 201);
  })
);

router.patch(
  "/items/:itemId",
  validate({ params: cartItemIdParamSchema, body: updateCartItemSchema }),
  asyncHandler(async (req, res) => {
    const result = await cartService.updateCartItemQuantity(
      req.user!.id,
      req.params.itemId as string,
      req.body.quantity
    );
    sendSuccess(res, result, "Cart updated");
  })
);

router.delete(
  "/items/:itemId",
  validate({ params: cartItemIdParamSchema }),
  asyncHandler(async (req, res) => {
    const result = await cartService.removeCartItem(req.user!.id, req.params.itemId as string);
    sendSuccess(res, result, "Item removed from cart");
  })
);

router.delete(
  "/",
  asyncHandler(async (req, res) => {
    const result = await cartService.clearCart(req.user!.id);
    sendSuccess(res, result, "Cart cleared");
  })
);

export default router;