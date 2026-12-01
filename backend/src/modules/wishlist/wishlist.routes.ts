import { Router } from "express";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../common/errors/AppError";
import { requireAuth } from "../../common/middleware/auth";
import { validate } from "../../common/middleware/validate";
import { asyncHandler } from "../../common/utils/asyncHandler";
import { sendSuccess } from "../../common/utils/response";
import { serializeProduct } from "../../common/utils/serializers";

const router = Router();
router.use(requireAuth);

const productIdParamSchema = z.object({
  productId: z.string().min(1),
});

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: {
        product: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    sendSuccess(res, {
      items: items
        .filter((item) => item.product.isActive)
        .map((item) => ({
          id: item.id,
          productId: item.productId,
          createdAt: item.createdAt.toISOString(),
          product: serializeProduct(item.product),
        })),
    });
  })
);

router.post(
  "/:productId",
  validate({ params: productIdParamSchema }),
  asyncHandler(async (req, res) => {
    const productId = req.params.productId as string;
    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true },
    });
    if (!product) {
      throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
    }

    await prisma.wishlistItem.upsert({
      where: {
        userId_productId: {
          userId: req.user!.id,
          productId,
        },
      },
      create: {
        userId: req.user!.id,
        productId,
      },
      update: {},
    });

    sendSuccess(res, { wishlisted: true }, "Added to wishlist", 201);
  })
);

router.delete(
  "/:productId",
  validate({ params: productIdParamSchema }),
  asyncHandler(async (req, res) => {
    const productId = req.params.productId as string;
    await prisma.wishlistItem.deleteMany({
      where: {
        userId: req.user!.id,
        productId,
      },
    });

    sendSuccess(res, { wishlisted: false }, "Removed from wishlist");
  })
);

export default router;