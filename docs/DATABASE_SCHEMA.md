# Database Schema Blueprint (Prisma)

All monetary values are stored as **integers in paise/cents** (`Int`).
Primary keys use `cuid()` or `uuid()`.

---

## Models & Relationships

1. **User**
   - `id`, `name`, `email` (unique), `passwordHash`, `phone?`, `role` (`"CUSTOMER" | "ADMIN"`), `createdAt`, `updatedAt`
   - Relations: `refreshTokens[]`, `addresses[]`, `cartItems[]`, `wishlistItems[]`, `orders[]`, `reviews[]`

2. **RefreshToken**
   - `id`, `tokenHash` (unique), `userId`, `expiresAt`, `revokedAt?`, `createdAt`

3. **Address**
   - `id`, `userId`, `fullName`, `phone`, `line1`, `line2?`, `city`, `state`, `postalCode`, `country`, `isDefault`, `createdAt`

4. **Category**
   - `id`, `name`, `slug` (unique), `description?`, `imageUrl?`, `parentId?`, `createdAt`, `updatedAt`
   - Relations: `parent?`, `children[]`, `products[]`

5. **Product**
   - `id`, `title`, `slug` (unique), `description`, `sku` (unique), `priceCents`, `compareAtPriceCents?`, `stock`, `imagesJson` (JSON string/array), `specsJson?`, `isFeatured`, `isActive`, `averageRating` (Float, default 0), `reviewCount` (Int, default 0), `categoryId`, `createdAt`, `updatedAt`

6. **CartItem**
   - `id`, `userId`, `productId`, `quantity`, `createdAt`, `updatedAt`
   - Unique constraint: `@@unique([userId, productId])`

7. **WishlistItem**
   - `id`, `userId`, `productId`, `createdAt`
   - Unique constraint: `@@unique([userId, productId])`

8. **Coupon**
   - `id`, `code` (unique, uppercase), `discountType` (`"PERCENT" | "FIXED"`), `discountValue`, `minOrderCents`, `maxDiscountCents?`, `usageLimit?`, `usedCount`, `expiresAt`, `isActive`, `createdAt`

9. **Order**
   - `id`, `orderNumber` (unique, e.g. `ORD-2026-0001`), `userId`, `status` (`"PENDING" | "CONFIRMED" | "PACKED" | "SHIPPED" | "DELIVERED" | "CANCELLED"`), `paymentMethod` (`"COD" | "ONLINE"`), `paymentStatus` (`"PENDING" | "PAID" | "FAILED" | "REFUNDED"`), `subtotalCents`, `discountCents`, `taxCents`, `shippingCents`, `totalCents`, `couponCode?`, `shippingAddressJson`, `createdAt`, `updatedAt`
   - Relations: `items[]`, `payment?`

10. **OrderItem**
    - `id`, `orderId`, `productId`, `productTitleSnapshot`, `productImageSnapshot?`, `unitPriceCents`, `quantity`, `lineTotalCents`

11. **Payment**
    - `id`, `orderId` (unique), `provider` (`"COD" | "MOCK_GATEWAY"`), `providerIntentId?` (unique), `amountCents`, `status` (`"PENDING" | "SUCCEEDED" | "FAILED"`), `rawPayloadJson?`, `createdAt`, `updatedAt`

12. **Review**
    - `id`, `userId`, `productId`, `rating` (1–5), `title?`, `comment`, `isVerifiedPurchase`, `createdAt`, `updatedAt`
    - Unique constraint: `@@unique([userId, productId])`
