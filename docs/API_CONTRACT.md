# API Contract — Backend <-> Frontend Single Source of Truth

**Base URL**: `/api/v1`  
**Currency Format**: Integer minor units (**paise/cents** — e.g., `₹499.00` = `49900`) to avoid floating-point errors.  
**JSON Key Naming**: Strictly `camelCase`.

---

## 1. Standard Response Envelopes

### Success Response
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

### Paginated Success Response
```json
{
  "success": true,
  "data": {
    "items": [],
    "pagination": {
      "page": 1,
      "limit": 12,
      "totalItems": 48,
      "totalPages": 4
    }
  }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "errorCode": "VALIDATION_ERROR",
  "details": [
    { "field": "email", "message": "Invalid email address" }
  ]
}
```

Standard HTTP Status Codes: `200`, `201`, `400`, `401`, `403`, `404`, `409` (conflict/out of stock), `422`, `429`, `500`.

### Auth Header
For protected routes:
`Authorization: Bearer <accessToken>`

---

## 2. Endpoints by Module

### Health
- `GET /health` -> `{ status: "ok", db: "connected", timestamp }`

### Auth (`/auth`)
- `POST /auth/register` — Body: `{ name, email, password }` -> `201` `{ user, accessToken, refreshToken }`
- `POST /auth/login` — Body: `{ email, password }` -> `200` `{ user, accessToken, refreshToken }`
- `POST /auth/refresh` — Body: `{ refreshToken }` -> `200` `{ accessToken, refreshToken }`
- `POST /auth/logout` — Body: `{ refreshToken }` -> `200` `{ loggedOut: true }`
- `GET /auth/me` *(Auth)* -> `200` `{ user }`

### Users & Addresses (`/users`) *(Auth)*
- `PATCH /users/me` — Body: `{ name?, phone? }` -> `200` `{ user }`
- `PATCH /users/me/password` — Body: `{ currentPassword, newPassword }` -> `200`
- `GET /users/me/addresses` -> `200` `{ addresses: Address[] }`
- `POST /users/me/addresses` — Body: `{ fullName, phone, line1, line2?, city, state, postalCode, country, isDefault? }` -> `201` `{ address }`
- `PATCH /users/me/addresses/:id` -> `200` `{ address }`
- `DELETE /users/me/addresses/:id` -> `200`

### Categories (`/categories`)
- `GET /categories` — Public list (with product counts) -> `200` `{ categories: Category[] }`
- `GET /categories/:slug` -> `200` `{ category }`

### Products (`/products`)
- `GET /products` — Query: `search`, `category` (slug), `minPrice`, `maxPrice`, `minRating`, `inStock`, `featured`, `sort` (`newest|price_asc|price_desc|rating_desc`), `page`, `limit` -> `200` Paginated `ProductSummary[]`
- `GET /products/:slug` -> `200` `{ product: ProductDetail }` (includes category, images, specs, recent reviews)

### Cart (`/cart`) *(Auth)*
- `GET /cart` -> `200` `{ items: CartItem[], summary: { subtotalCents, discountCents, taxCents, shippingCents, totalCents, freeShippingRemainingCents } }`
- `POST /cart/items` — Body: `{ productId, quantity }` -> `201` (same cart payload)
- `PATCH /cart/items/:itemId` — Body: `{ quantity }` -> `200` (same cart payload)
- `DELETE /cart/items/:itemId` -> `200` (same cart payload)
- `DELETE /cart` -> `200` (cleared cart payload)

### Wishlist (`/wishlist`) *(Auth)*
- `GET /wishlist` -> `200` `{ items: WishlistItem[] }`
- `POST /wishlist/:productId` -> `201` `{ wishlisted: true }`
- `DELETE /wishlist/:productId` -> `200` `{ wishlisted: false }`

### Coupons (`/coupons`) *(Auth)*
- `POST /coupons/validate` — Body: `{ code }` -> `200` `{ valid: true, code, discountType, discountValue, discountCents, summary }`

### Orders (`/orders`) *(Auth)*
- `POST /orders` — Body: `{ addressId, paymentMethod: "COD" | "ONLINE", couponCode? }` -> `201` `{ order, payment? }`
- `GET /orders` — Query: `page`, `limit`, `status?` -> `200` Paginated `OrderSummary[]`
- `GET /orders/:id` -> `200` `{ order: OrderDetail }`
- `POST /orders/:id/cancel` — Cancels `PENDING`/`CONFIRMED` order & restores stock -> `200` `{ order }`

### Payments (`/payments`)
- `POST /payments/intent` *(Auth)* — Body: `{ orderId }` -> `201` `{ paymentIntentId, provider, amountCents, status: "PENDING" }`
- `POST /payments/confirm` *(Auth — for hackathon mock checkout)* — Body: `{ paymentIntentId, simulateSuccess: true | false }` -> `200` `{ payment, order }`
- `POST /payments/webhook` *(Webhook signature header)* — Verifies HMAC signature & updates order/payment status idempotently -> `200`

### Reviews (`/products/:productId/reviews`)
- `GET /products/:productId/reviews` — Query: `page`, `limit` -> `200` Paginated `Review[]`
- `POST /products/:productId/reviews` *(Auth)* — Body: `{ rating: 1..5, title?, comment }` -> `201` `{ review }`
- `DELETE /products/:productId/reviews/:reviewId` *(Auth — owner or admin)* -> `200`

### Admin (`/admin`) *(Auth + `ADMIN` role)*
- `GET /admin/analytics` -> `200` `{ totalRevenueCents, totalOrders, totalUsers, totalProducts, ordersByStatus, lowStockProducts, topProducts }`
- `POST /admin/categories` / `PATCH /admin/categories/:id` / `DELETE /admin/categories/:id`
- `POST /admin/products` / `PATCH /admin/products/:id` / `DELETE /admin/products/:id`
- `GET /admin/orders` / `PATCH /admin/orders/:id/status` — Body: `{ status }`
- `GET /admin/coupons` / `POST /admin/coupons` / `PATCH /admin/coupons/:id` / `DELETE /admin/coupons/:id`

---

## 3. Core DTO Shapes (Frontend & Backend Must Match)

```ts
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
```

> **Rule**: Need to add or change an endpoint/field? Request the Team Lead to update `docs/API_CONTRACT.md` first before editing code.
