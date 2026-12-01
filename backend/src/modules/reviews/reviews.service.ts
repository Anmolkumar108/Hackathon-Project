import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/AppError";
import { buildPaginationMeta, getPagination } from "../../common/utils/pagination";
import { serializeReview } from "../../common/utils/serializers";

async function recalculateProductRating(
  tx: Prisma.TransactionClient,
  productId: string
) {
  const agg = await tx.review.aggregate({
    where: { productId },
    _avg: { rating: true },
    _count: { _all: true },
  });

  await tx.product.update({
    where: { id: productId },
    data: {
      averageRating: agg._avg.rating ? Number(agg._avg.rating.toFixed(2)) : 0,
      reviewCount: agg._count._all,
    },
  });
}

export async function listProductReviews(
  productId: string,
  pageInput: number,
  limitInput: number
) {
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
  });
  if (!product) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  const { page, limit, skip, take } = getPagination(pageInput, limitInput);
  const [totalItems, reviews] = await Promise.all([
    prisma.review.count({ where: { productId } }),
    prisma.review.findMany({
      where: { productId },
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        user: { select: { id: true, name: true } },
      },
    }),
  ]);

  return {
    items: reviews.map(serializeReview),
    pagination: buildPaginationMeta(page, limit, totalItems),
  };
}

export async function createProductReview(
  userId: string,
  productId: string,
  input: { rating: number; title?: string; comment: string }
) {
  const product = await prisma.product.findFirst({
    where: { id: productId, isActive: true },
  });
  if (!product) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  const existing = await prisma.review.findUnique({
    where: { userId_productId: { userId, productId } },
  });
  if (existing) {
    throw new ConflictError("You have already reviewed this product", "REVIEW_EXISTS");
  }

  const deliveredOrder = await prisma.order.findFirst({
    where: {
      userId,
      status: "DELIVERED",
      items: {
        some: { productId },
      },
    },
    select: { id: true },
  });

  const review = await prisma.$transaction(async (tx) => {
    const created = await tx.review.create({
      data: {
        userId,
        productId,
        rating: input.rating,
        title: input.title ?? null,
        comment: input.comment,
        isVerifiedPurchase: Boolean(deliveredOrder),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    await recalculateProductRating(tx, productId);
    return created;
  });

  return { review: serializeReview(review) };
}

export async function deleteProductReview(
  userId: string,
  role: string,
  productId: string,
  reviewId: string
) {
  const review = await prisma.review.findUnique({ where: { id: reviewId } });
  if (!review || review.productId !== productId) {
    throw new NotFoundError("Review not found", "REVIEW_NOT_FOUND");
  }

  if (review.userId !== userId && role !== "ADMIN") {
    throw new ForbiddenError("You cannot delete this review", "FORBIDDEN");
  }

  await prisma.$transaction(async (tx) => {
    await tx.review.delete({ where: { id: reviewId } });
    await recalculateProductRating(tx, productId);
  });

  return { deleted: true };
}