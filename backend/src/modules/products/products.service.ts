import { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { NotFoundError } from "../../common/errors/AppError";
import { buildPaginationMeta, getPagination } from "../../common/utils/pagination";
import { serializeProduct, serializeReview } from "../../common/utils/serializers";

export interface ListProductsFilter {
  search?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  inStock?: boolean;
  featured?: boolean;
  sort: "newest" | "price_asc" | "price_desc" | "rating_desc" | "popular";
  page: number;
  limit: number;
}

export async function listProducts(filter: ListProductsFilter) {
  const { page, limit, skip, take } = getPagination(filter.page, filter.limit);

  const where: Prisma.ProductWhereInput = {
    isActive: true,
  };

  if (filter.search) {
    const term = filter.search.trim();
    where.OR = [
      { title: { contains: term } },
      { description: { contains: term } },
      { sku: { contains: term } },
    ];
  }

  if (filter.category) {
    const category = await prisma.category.findUnique({
      where: { slug: filter.category },
      include: { children: { select: { id: true } } },
    });
    if (!category) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, limit, 0),
      };
    }
    const categoryIds = [category.id, ...category.children.map((c) => c.id)];
    where.categoryId = { in: categoryIds };
  }

  if (filter.minPrice !== undefined || filter.maxPrice !== undefined) {
    where.priceCents = {
      ...(filter.minPrice !== undefined ? { gte: filter.minPrice } : {}),
      ...(filter.maxPrice !== undefined ? { lte: filter.maxPrice } : {}),
    };
  }

  if (filter.minRating !== undefined) {
    where.averageRating = { gte: filter.minRating };
  }

  if (filter.inStock) {
    where.stock = { gt: 0 };
  }

  if (filter.featured !== undefined) {
    where.isFeatured = filter.featured;
  }

  const orderByMap: Record<
    ListProductsFilter["sort"],
    Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[]
  > = {
    newest: { createdAt: "desc" },
    price_asc: { priceCents: "asc" },
    price_desc: { priceCents: "desc" },
    rating_desc: [{ averageRating: "desc" }, { reviewCount: "desc" }],
    popular: [{ reviewCount: "desc" }, { averageRating: "desc" }],
  };

  const [totalItems, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy: orderByMap[filter.sort],
      skip,
      take,
      include: {
        category: { select: { id: true, name: true, slug: true } },
      },
    }),
  ]);

  return {
    items: products.map(serializeProduct),
    pagination: buildPaginationMeta(page, limit, totalItems),
  };
}

export async function getProductBySlug(slug: string) {
  const product = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      reviews: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          user: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!product) {
    throw new NotFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  return {
    product: {
      ...serializeProduct(product),
      recentReviews: product.reviews.map(serializeReview),
    },
  };
}