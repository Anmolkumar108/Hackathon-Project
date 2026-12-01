import crypto from "crypto";
import { prisma } from "../../config/prisma";
import { env } from "../../config/env";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from "../../common/errors/AppError";
import { serializeOrder, serializePayment } from "../../common/utils/serializers";

export async function createPaymentIntent(userId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { payment: true },
  });

  if (!order) {
    throw new NotFoundError("Order not found", "ORDER_NOT_FOUND");
  }
  if (order.userId !== userId) {
    throw new ForbiddenError("You do not have access to this order", "FORBIDDEN");
  }
  if (order.paymentMethod !== "ONLINE") {
    throw new BadRequestError(
      "Payment intent is only available for ONLINE orders",
      "INVALID_PAYMENT_METHOD"
    );
  }
  if (order.status === "CANCELLED") {
    throw new ConflictError("Cannot pay for a cancelled order", "ORDER_CANCELLED");
  }
  if (order.paymentStatus === "PAID") {
    throw new ConflictError("Order is already paid", "ORDER_ALREADY_PAID");
  }

  let payment = order.payment;
  if (!payment) {
    payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        provider: "MOCK_GATEWAY",
        providerIntentId: `pi_${crypto.randomUUID().replace(/-/g, "")}`,
        amountCents: order.totalCents,
        status: "PENDING",
      },
    });
  } else if (!payment.providerIntentId) {
    payment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        providerIntentId: `pi_${crypto.randomUUID().replace(/-/g, "")}`,
      },
    });
  }

  return {
    paymentIntentId: payment.providerIntentId!,
    provider: payment.provider,
    amountCents: payment.amountCents,
    status: payment.status,
  };
}

async function applyPaymentOutcome(
  paymentIntentId: string,
  succeeded: boolean,
  rawPayload?: unknown,
  ownerUserId?: string
) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { providerIntentId: paymentIntentId },
      include: {
        order: {
          include: { items: true, payment: true },
        },
      },
    });

    if (!payment) {
      throw new NotFoundError("Payment intent not found", "PAYMENT_NOT_FOUND");
    }

    if (ownerUserId && payment.order.userId !== ownerUserId) {
      throw new ForbiddenError("You do not have access to this payment", "FORBIDDEN");
    }

    // Idempotent check: already finalized in the same state
    if (payment.status === "SUCCEEDED" && succeeded) {
      return {
        payment: serializePayment(payment),
        order: serializeOrder(payment.order),
      };
    }

    if (payment.status === "SUCCEEDED" && !succeeded) {
      throw new ConflictError("Payment has already succeeded", "PAYMENT_ALREADY_SUCCEEDED");
    }

    if (payment.order.status === "CANCELLED") {
      throw new ConflictError("Cannot confirm payment for a cancelled order", "ORDER_CANCELLED");
    }

    const updatedPayment = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: succeeded ? "SUCCEEDED" : "FAILED",
        ...(rawPayload !== undefined ? { rawPayloadJson: JSON.stringify(rawPayload) } : {}),
      },
    });

    const nextOrderStatus = succeeded
      ? payment.order.status === "PENDING"
        ? "CONFIRMED"
        : payment.order.status
      : payment.order.status;

    const updatedOrder = await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paymentStatus: succeeded ? "PAID" : "FAILED",
        status: nextOrderStatus,
      },
      include: {
        items: true,
        payment: true,
      },
    });

    return {
      payment: serializePayment(updatedPayment),
      order: serializeOrder(updatedOrder),
    };
  });
}

export async function confirmPayment(
  userId: string,
  input: { paymentIntentId: string; simulateSuccess: boolean }
) {
  return applyPaymentOutcome(input.paymentIntentId, input.simulateSuccess, input, userId);
}

export function verifyWebhookSignature(rawBody: Buffer | string, signatureHeader?: string) {
  if (!signatureHeader) {
    throw new UnauthorizedError("Missing webhook signature", "INVALID_WEBHOOK_SIGNATURE");
  }

  const normalizedHeader = signatureHeader.startsWith("sha256=")
    ? signatureHeader.slice(7)
    : signatureHeader;

  const expected = crypto
    .createHmac("sha256", env.WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const sigBuf = Buffer.from(normalizedHeader, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    throw new UnauthorizedError("Invalid webhook signature", "INVALID_WEBHOOK_SIGNATURE");
  }
}

export async function handleWebhook(input: {
  paymentIntentId: string;
  event: "payment.succeeded" | "payment.failed";
  eventId?: string;
}) {
  const succeeded = input.event === "payment.succeeded";
  const result = await applyPaymentOutcome(input.paymentIntentId, succeeded, input);
  return {
    received: true,
    ...result,
  };
}