import { Router } from "express";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";
import {
  confirmPaymentSchema,
  createPaymentIntentSchema,
  paymentWebhookSchema,
} from "./payments.schema";
import * as paymentsService from "./payments.service";

const router = Router();

router.post(
  "/intent",
  requireAuth,
  validate({ body: createPaymentIntentSchema }),
  asyncHandler(async (req, res) => {
    const result = await paymentsService.createPaymentIntent(
      req.user!.id,
      req.body.orderId
    );
    sendSuccess(res, result, "Payment intent created", 201);
  })
);

router.post(
  "/confirm",
  requireAuth,
  validate({ body: confirmPaymentSchema }),
  asyncHandler(async (req, res) => {
    const result = await paymentsService.confirmPayment(req.user!.id, req.body);
    sendSuccess(res, result, "Payment processed");
  })
);

router.post(
  "/webhook",
  validate({ body: paymentWebhookSchema }),
  asyncHandler(async (req, res) => {
    const signature =
      (req.headers["x-webhook-signature"] as string | undefined) ||
      (req.headers["x-shopforge-signature"] as string | undefined);
    const payload = req.rawBody ?? JSON.stringify(req.body);

    paymentsService.verifyWebhookSignature(payload, signature);
    const result = await paymentsService.handleWebhook(req.body);
    sendSuccess(res, result, "Webhook processed");
  })
);

export default router;