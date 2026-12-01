import { prisma } from "../../config/prisma";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../common/errors/AppError";
import { buildPaginationMeta, getPagination } from "../../common/utils/pagination";
import { serializeOrder, serializeProduct } from "../../common/utils/serializers";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PACKED",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
] as const;

export async function getAnalytics() {
  const [
    orders,
    totalOrders,
    totalUsers,
    totalProducts,
    groupedStatuses,
    lowStockProducts,
    topItems,
  ] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
        OR: [{ paymentStatus: "PAID" }, { paymentMethod: "COD" }],
      },
      select: { totalCents: true },
    }),
    prisma.order.count(),
    prisma.user.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    prisma.product.findMany({
      where: { isActive: true, stock: { lte: 5 } },
      orderBy: { stock: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        sku: true,
        stock: true,
        priceCents: true,
      },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "productTitleSnapshot"],
      where: {
        order: { status: { not: "CANCELLED" } },
      },
      _sum: {
        quantity: true,
        lineTotalCents: true,
      },
      orderBy: {
        _sum: { quantity: "desc" },
      },
      take: 5,
    }),
  ]);

  const totalRevenueCents = orders.reduce((sum, o) => sum + o.totalCents, 0);

  const ordersByStatus: Record<string, number> = {};
  for (const s of ORDER_STATUSES) {
    ordersByStatus[s] = 0;
  }
  for (const row of groupedStatuses) {
    ordersByStatus[row.status] = row._count._all;
  }

  const topProducts = topItems.map((item) => ({
    productId: item.productId,
    title: item.productTitleSnapshot,
    totalQuantitySold: item._sum.quantity ?? 0,
    totalRevenueCents: item._sum.lineTotalCents ?? 0,
  }));

  return {
    totalRevenueCents,
    totalOrders,
    totalUsers,
    totalProducts,
    ordersByStatus,
    lowStockProducts,
    topProducts,
  };
}

export async function createCategory(input: {
  name: string;
  slug?: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
}) {
  const slug = input.slug ? slugify(input.slug) : slugify(input.name);
  if (input.parentId) {
    const parent = await prisma.category.findUnique({ where: { id: input.parentId } });
    if (!parent) {
      throw new NotFoundError("Parent category not found", "CATEGORY_NOT_FOUND");
    }
  }

  const category = await prisma.category.create({
    data: {
      name: input.name,
      slug,
      description: input.description ?? null,
      imageUrl: input.imageUrl ?? null,
      parentId: input.parentId ?? null,
    },
  });

  return { category };
}

export async function updateCategory(
  id: string,
  input: Partial<{
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
    parentId: string | null;
  }>
) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Category not found", "CATEGORY_NOT_FOUND");
  }
  if (input.parentId === id) {
    throw new BadRequestError("Category cannot be its own parent", "INVALID_PARENT");
  }

  const category = await prisma.category.update({
    where: { id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.slug !== undefined ? { slug: slugify(input.slug) } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
      ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
    },
  });

  return { category };
}

export async function deleteCategory(id: string) {
  const existing = await prisma.category.findUnique({
    where: { id },
    include: { _count: { select: { products: true } } },
  });
  if (!existing) {
    throw new NotFoundError("Category not found", "CATEGORY_NOT_FOUND");
  }
  if (existing._count.products > 0) {
    throw new ConflictError(
      "Cannot delete category with existing products",
      "CATEGORY_IN_USE"
    );
  }

  await prisma.category.delete({ where: { id } });
  return { deleted: true };
}

export async function createProduct(input: {
  title: string;
  slug?: string;
  description: string;
  sku: string;
  priceCents: number;
  compareAtPriceCents?: number | null;
  stock: number;
  images: string[];
  specs?: Record<string, string> | null;
  isFeatured: boolean;
  isActive: boolean;
  categoryId: string;
}) {
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) {
    throw new NotFoundError("Category not found", "CATEGORY_NOT_FOUND");
  }

  const slug = input.slug ? slugify(input.slug) : slugify(input.title);
  const product = await prisma.product.create({
    data: {
      title: input.title,
      slug,
      description: input.description,
      sku: input.sku,
      priceCents: input.priceCents,
      compareAtPriceCents: input.compareAtPriceCents ?? null,
      stock: input.stock,
      imagesJson: JSON.stringify(input.images),
      specsJson: input.specs ? JSON.stringify(input.specs) : null,
      isFeatured: input.isFeatured,
      isActive: input.isActive,
      categoryId: input.categoryId,
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  return { product: serializeProduct(product) };
}

export async function updateProduct(
  id: string,
  input: Partial<{
    title: string;
    slug: string;
    description: string;
    sku: string;
    priceCents: number;
    compareAtPriceCents: number | null;
    stock: number;
    images: string[];
    specs: Record<string, string> | null;
    isFeatured: boolean;
    isActive: boolean;
    categoryId: string;
  }>
) {
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  if (input.categoryId) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) {
      throw new NotFoundError("Category not found", "CATEGORY_NOT_FOUND");
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.slug !== undefined ? { slug: slugify(input.slug) } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.sku !== undefined ? { sku: input.sku } : {}),
      ...(input.priceCents !== undefined ? { priceCents: input.priceCents } : {}),
      ...(input.compareAtPriceCents !== undefined
        ? { compareAtPriceCents: input.compareAtPriceCents }
        : {}),
      ...(input.stock !== undefined ? { stock: input.stock } : {}),
      ...(input.images !== undefined ? { imagesJson: JSON.stringify(input.images) } : {}),
      ...(input.specs !== undefined
        ? { specsJson: input.specs ? JSON.stringify(input.specs) : null }
        : {}),
      ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  return { product: serializeProduct(product) };
}

export async function deleteProduct(id: string) {
  const existing = await prisma.product.findUnique({
    where: { id },
    include: { _count: { select: { orderItems: true } } },
  });
  if (!existing) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  if (existing._count.orderItems > 0) {
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    return { deleted: true, softDeleted: true };
  }

  await prisma.product.delete({ where: { id } });
  return { deleted: true, softDeleted: false };
}

export async function listAllOrders(filter: {
  page: number;
  limit: number;
  status?: string;
}) {
  const { page, limit, skip, take } = getPagination(filter.page, filter.limit);
  const where = filter.status ? { status: filter.status } : {};

  const [totalItems, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: true,
        payment: true,
      },
    }),
  ]);

  return {
    items: orders.map((order) => ({
      ...serializeOrder(order),
      user: order.user,
    })),
    pagination: buildPaginationMeta(page, limit, totalItems),
  };
}

export async function updateOrderStatus(orderId: string, nextStatus: string) {
  const updatedOrder = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id: orderId },
      include: { items: true, payment: true },
    });

    if (!order) {
      throw new NotFoundError("Order not found", "ORDER_NOT_FOUND");
    }

    if (order.status === "CANCELLED" && nextStatus !== "CANCELLED") {
      throw new ConflictError(
        "Cancelled orders cannot transition to another status",
        "INVALID_STATUS_TRANSITION"
      );
    }

    if (order.status === "DELIVERED" && nextStatus !== "DELIVERED") {
      throw new ConflictError(
        "Delivered orders cannot be modified",
        "INVALID_STATUS_TRANSITION"
      );
    }

    if (nextStatus === "CANCELLED" && order.status !== "CANCELLED") {
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }

    const paymentStatusUpdate =
      nextStatus === "CANCELLED" && order.paymentStatus === "PAID"
        ? "REFUNDED"
        : nextStatus === "DELIVERED" &&
            order.paymentMethod === "COD" &&
            order.paymentStatus === "PENDING"
          ? "PAID"
          : order.paymentStatus;

    return tx.order.update({
      where: { id: orderId },
      data: {
        status: nextStatus,
        paymentStatus: paymentStatusUpdate,
      },
      include: { items: true, payment: true },
    });
  });

  return { order: serializeOrder(updatedOrder) };
}

export async function listCoupons() {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  });
  return {
    coupons: coupons.map((c) => ({
      ...c,
      expiresAt: c.expiresAt.toISOString(),
      createdAt: c.createdAt.toISOString(),
    })),
  };
}

export async function createCoupon(input: {
  code: string;
  discountType: "PERCENT" | "FIXED";
  discountValue: number;
  minOrderCents: number;
  maxDiscountCents?: number | null;
  usageLimit?: number | null;
  expiresAt: Date;
  isActive: boolean;
}) {
  const coupon = await prisma.coupon.create({
    data: {
      code: input.code,
      discountType: input.discountType,
      discountValue: input.discountValue,
      minOrderCents: input.minOrderCents,
      maxDiscountCents: input.maxDiscountCents ?? null,
      usageLimit: input.usageLimit ?? null,
      expiresAt: input.expiresAt,
      isActive: input.isActive,
    },
  });

  return {
    coupon: {
      ...coupon,
      expiresAt: coupon.expiresAt.toISOString(),
      createdAt: coupon.createdAt.toISOString(),
    },
  };
}

export async function updateCoupon(
  id: string,
  input: Partial<{
    discountType: "PERCENT" | "FIXED";
    discountValue: number;
    minOrderCents: number;
    maxDiscountCents: number | null;
    usageLimit: number | null;
    expiresAt: Date;
    isActive: boolean;
  }>
) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Coupon not found", "COUPON_NOT_FOUND");
  }

  const nextType = input.discountType ?? existing.discountType;
  const nextVal = input.discountValue ?? existing.discountValue;
  if (nextType === "PERCENT" && nextVal > 100) {
    throw new BadRequestError("Percentage discount cannot exceed 100", "VALIDATION_ERROR");
  }

  const coupon = await prisma.coupon.update({
    where: { id },
    data: {
      ...(input.discountType !== undefined ? { discountType: input.discountType } : {}),
      ...(input.discountValue !== undefined ? { discountValue: input.discountValue } : {}),
      ...(input.minOrderCents !== undefined ? { minOrderCents: input.minOrderCents } : {}),
      ...(input.maxDiscountCents !== undefined
        ? { maxDiscountCents: input.maxDiscountCents }
        : {}),
      ...(input.usageLimit !== undefined ? { usageLimit: input.usageLimit } : {}),
      ...(input.expiresAt !== undefined ? { expiresAt: input.expiresAt } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return {
    coupon: {
      ...coupon,
      expiresAt: coupon.expiresAt.toISOString(),
      createdAt: coupon.createdAt.toISOString(),
    },
  };
}

export async function deleteCoupon(id: string) {
  const existing = await prisma.coupon.findUnique({ where: { id } });
  if (!existing) {
    throw new NotFoundError("Coupon not found", "COUPON_NOT_FOUND");
  }
  await prisma.coupon.delete({ where: { id } });
  return { deleted: true };
}