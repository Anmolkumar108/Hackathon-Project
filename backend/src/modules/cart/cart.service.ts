import { prisma } from "../../config/prisma";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/AppError";
import { calculateOrderTotals } from "../../common/utils/priceCalculator";

function parseImages(raw: string): string[] {
  try {
    return JSON.parse(raw) as string[];
  } catch {
    return [];
  }
}

export async function getCartPayload(userId: string) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
    include: {
      product: true,
    },
  });

  const activeRows = rows.filter((row) => row.product.isActive);

  let subtotalCents = 0;
  const items = activeRows.map((row) => {
    const lineTotalCents = row.product.priceCents * row.quantity;
    subtotalCents += lineTotalCents;

    return {
      id: row.id,
      productId: row.productId,
      quantity: row.quantity,
      lineTotalCents,
      product: {
        id: row.product.id,
        title: row.product.title,
        slug: row.product.slug,
        sku: row.product.sku,
        priceCents: row.product.priceCents,
        compareAtPriceCents: row.product.compareAtPriceCents ?? null,
        stock: row.product.stock,
        images: parseImages(row.product.imagesJson),
        isActive: row.product.isActive,
      },
    };
  });

  const summary = calculateOrderTotals(subtotalCents, 0);
  return { items, summary };
}

export async function addCartItem(
  userId: string,
  input: { productId: string; quantity: number }
) {
  const product = await prisma.product.findFirst({
    where: { id: input.productId, isActive: true },
  });

  if (!product) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  const existing = await prisma.cartItem.findUnique({
    where: { userId_productId: { userId, productId: input.productId } },
  });

  const nextQuantity = (existing?.quantity ?? 0) + input.quantity;
  if (nextQuantity > product.stock) {
    throw new ConflictError(
      `Only ${product.stock} unit(s) available in stock`,
      "INSUFFICIENT_STOCK"
    );
  }

  await prisma.cartItem.upsert({
    where: { userId_productId: { userId, productId: input.productId } },
    create: {
      userId,
      productId: input.productId,
      quantity: input.quantity,
    },
    update: {
      quantity: nextQuantity,
    },
  });

  return getCartPayload(userId);
}

export async function updateCartItemQuantity(
  userId: string,
  itemId: string,
  quantity: number
) {
  const item = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: { product: true },
  });

  if (!item) {
    throw new NotFoundError("Cart item not found", "CART_ITEM_NOT_FOUND");
  }
  if (item.userId !== userId) {
    throw new ForbiddenError("You do not have access to this cart item", "FORBIDDEN");
  }
  if (!item.product.isActive) {
    throw new ConflictError("Product is no longer available", "PRODUCT_UNAVAILABLE");
  }
  if (quantity > item.product.stock) {
    throw new ConflictError(
      `Only ${item.product.stock} unit(s) available in stock`,
      "INSUFFICIENT_STOCK"
    );
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
  });

  return getCartPayload(userId);
}

export async function removeCartItem(userId: string, itemId: string) {
  const item = await prisma.cartItem.findUnique({ where: { id: itemId } });
  if (!item) {
    throw new NotFoundError("Cart item not found", "CART_ITEM_NOT_FOUND");
  }
  if (item.userId !== userId) {
    throw new ForbiddenError("You do not have access to this cart item", "FORBIDDEN");
  }

  await prisma.cartItem.delete({ where: { id: itemId } });
  return getCartPayload(userId);
}

export async function clearCart(userId: string) {
  await prisma.cartItem.deleteMany({ where: { userId } });
  return getCartPayload(userId);
}