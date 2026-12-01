import type { Address, Category, Order, OrderItem, Payment, Product, Review, User } from "@prisma/client";

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "CUSTOMER" | "ADMIN";
  createdAt: string;
}

export interface ProductDTO {
  id: string;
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
  averageRating: number;
  reviewCount: number;
  category: { id: string; name: string; slug: string };
}

export function serializeUser(user: User): UserDTO {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    role: user.role as "CUSTOMER" | "ADMIN",
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeAddress(address: Address) {
  return {
    id: address.id,
    fullName: address.fullName,
    phone: address.phone,
    line1: address.line1,
    line2: address.line2 ?? null,
    city: address.city,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
    isDefault: address.isDefault,
    createdAt: address.createdAt.toISOString(),
  };
}

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function serializeProduct(
  product: Product & { category: Pick<Category, "id" | "name" | "slug"> }
): ProductDTO {
  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    description: product.description,
    sku: product.sku,
    priceCents: product.priceCents,
    compareAtPriceCents: product.compareAtPriceCents ?? null,
    stock: product.stock,
    images: safeParseJson<string[]>(product.imagesJson, []),
    specs: safeParseJson<Record<string, string> | null>(product.specsJson, null),
    isFeatured: product.isFeatured,
    averageRating: Number(product.averageRating.toFixed(2)),
    reviewCount: product.reviewCount,
    category: {
      id: product.category.id,
      name: product.category.name,
      slug: product.category.slug,
    },
  };
}

export function serializeReview(
  review: Review & { user?: Pick<User, "id" | "name"> }
) {
  return {
    id: review.id,
    productId: review.productId,
    userId: review.userId,
    rating: review.rating,
    title: review.title ?? null,
    comment: review.comment,
    isVerifiedPurchase: review.isVerifiedPurchase,
    createdAt: review.createdAt.toISOString(),
    updatedAt: review.updatedAt.toISOString(),
    ...(review.user ? { user: { id: review.user.id, name: review.user.name } } : {}),
  };
}

export function serializePayment(payment: Payment | null | undefined) {
  if (!payment) return null;
  return {
    id: payment.id,
    orderId: payment.orderId,
    provider: payment.provider,
    paymentIntentId: payment.providerIntentId ?? null,
    amountCents: payment.amountCents,
    status: payment.status,
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
  };
}

export function serializeOrder(
  order: Order & { items?: OrderItem[]; payment?: Payment | null }
) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    userId: order.userId,
    status: order.status,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    taxCents: order.taxCents,
    shippingCents: order.shippingCents,
    totalCents: order.totalCents,
    couponCode: order.couponCode ?? null,
    shippingAddress: safeParseJson<Record<string, unknown>>(order.shippingAddressJson, {}),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    ...(order.items
      ? {
          items: order.items.map((item) => ({
            id: item.id,
            productId: item.productId,
            productTitleSnapshot: item.productTitleSnapshot,
            productImageSnapshot: item.productImageSnapshot ?? null,
            unitPriceCents: item.unitPriceCents,
            quantity: item.quantity,
            lineTotalCents: item.lineTotalCents,
          })),
        }
      : {}),
    ...(order.payment !== undefined ? { payment: serializePayment(order.payment) } : {}),
  };
}