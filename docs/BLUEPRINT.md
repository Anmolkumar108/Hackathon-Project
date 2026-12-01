# ShopForge — Complete E-Commerce Blueprint

This document is the **master blueprint** for our hackathon practice project. Every team member and Antigravity assistant must follow this plan so Backend, Frontend, and Team Lead work in sync without breaking each other's code.

---

## 1. Recommended Tech Stack

| Layer | Choice | Why for Hackathon Practice |
| :--- | :--- | :--- |
| **Backend** | Node.js + Express + TypeScript | Fast setup, strong typing, huge ecosystem |
| **ORM & Database** | Prisma ORM + SQLite (dev) / PostgreSQL (prod) | Zero-setup local DB (`dev.db`) for practice; 1-line switch to PostgreSQL for deployment |
| **Validation** | Zod | Strict request validation + clean error messages |
| **Auth & Security** | JWT (Access + Refresh Tokens), `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Production-grade security out of the box |
| **Testing** | Vitest / Jest + Supertest | Fast automated API integration tests |
| **Frontend** | React + Vite + TypeScript + Tailwind CSS | Rapid UI development, type-safe API integration |
| **State / Fetching** | TanStack Query (or clean Fetch/Axios + Context) | Easy caching, loading states, cart/auth persistence |

---

## 2. Complete E-Commerce Feature List

Features are divided into **Phase 1 (Core MVP — Must Have First)** and **Phase 2 (Pro Hackathon Features — Makes Project Stand Out)**.

### A. User & Authentication Features
1. **Register & Login** (Email + Password with bcrypt hashing)
2. **JWT Access + Refresh Token Rotation** (Secure session + `/auth/refresh` + `/auth/logout`)
3. **Role-Based Access Control (RBAC)**: `CUSTOMER` and `ADMIN` roles
4. **User Profile Management**: View/update name, phone, change password
5. **Saved Shipping Addresses**: Multiple addresses per user + `isDefault` address toggle

### B. Product Catalog & Discovery Features
6. **Hierarchical Categories**: Categories with `slug`, `name`, `imageUrl`, parent-child support
7. **Product Management**: Title, slug, description, price (stored in integer paise/cents to avoid float bugs), compare-at price (MRP), stock count, SKU, multiple images, specs JSON, `isFeatured`, `isActive`
8. **Smart Search, Filter & Sort**:
   - Full-text keyword search (`?search=shoes`)
   - Category filter (`?category=electronics`)
   - Price range filter (`?minPrice=500&maxPrice=5000`)
   - Minimum rating filter (`?minRating=4`)
   - In-stock only toggle (`?inStock=true`)
   - Sorting (`newest`, `price_asc`, `price_desc`, `rating_desc`, `popular`)
   - Pagination (`?page=1&limit=12`)

### C. Shopping Cart, Wishlist & Coupons (Phase 1 & 2)
9. **Persistent Server-Side Cart**:
   - Add item, update quantity, remove item, clear cart
   - Automatic stock validation (cannot add more than `product.stock`)
   - Server-calculated live summary: `subtotal`, `discount`, `tax`, `shipping`, `total`
   - Free shipping above configurable threshold (e.g., ₹999)
10. **Wishlist / Save for Later**: Toggle products in wishlist, move item from wishlist directly to cart
11. **Coupons & Promo Codes**:
    - Percentage (`15% OFF`) or Fixed (`₹200 OFF`) discounts
    - Min order amount check, max discount cap, expiry date, usage limit, one-click apply/preview on cart

### D. Checkout, Orders & Payments
12. **Atomic Checkout & Stock Deduction**:
    - Order creation wrapped in a **database transaction**: verify stock -> apply coupon -> create `Order` + `OrderItem` snapshot (price & title frozen at purchase time) -> decrement product stock -> clear cart
13. **Order Lifecycle Tracking**:
    - `PENDING` -> `CONFIRMED` -> `PACKED` -> `SHIPPED` -> `DELIVERED` / `CANCELLED`
    - Customer can view order history, order detail, and cancel `PENDING`/`CONFIRMED` orders (which automatically restores stock!)
14. **Payment Flow (Hackathon-Ready)**:
    - Supports **COD (Cash on Delivery)** and **Online Test Payment (Mock Gateway / Razorpay-style Intent + Webhook Verification)**
    - Idempotent payment confirmation so double-clicks never double-charge or double-create orders

### E. Reviews, Ratings & Admin Dashboard (Phase 2)
15. **Product Reviews & Ratings**:
    - 1–5 star ratings + review comment
    - Verified Purchase badge (checks if user actually delivered-ordered the product)
    - Automatically recalculates `averageRating` & `reviewCount` on the Product
16. **Admin Dashboard & Analytics**:
    - Create/Update/Delete products & categories
    - View all orders & update order status
    - Create/deactivate coupons
    - **Analytics Endpoint**: Total Revenue, Total Orders, Orders by Status, Top Selling Products, Low Stock Alerts (`stock <= 5`)

### F. Backend Reliability & DX Features (Must Build in `backend/`)
17. **Global Error Handling** with standard JSON error envelope
18. **Health Check** (`GET /api/v1/health`) checking server + database connectivity
19. **Database Seed Script** (`prisma/seed.ts`) creating 1 Admin user, 2 Customer users, 5+ Categories, 20+ realistic Products, and sample Coupons so Frontend can test immediately
20. **Automated API Tests** covering Auth, Catalog, Cart, Coupons, and Atomic Order Checkout

---

## 3. Target Folder Architecture

### `backend/` (Owned by Backend Dev)
```text
backend/
├── GEMINI.md                    # Backend-specific Antigravity rules
├── package.json
├── tsconfig.json
├── .env.example                 # Template env vars (never commit real .env)
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
├── src/
│   ├── app.ts                   # Express app, middleware, routes
│   ├── server.ts                # Server startup & graceful shutdown
│   ├── config/
│   │   └── env.ts               # Validated env config (Zod)
│   ├── common/
│   │   ├── errors/              # AppError, NotFoundError, ValidationError
│   │   ├── middleware/          # auth, roleGuard, validate, errorHandler, rateLimiter
│   │   └── utils/               # jwt, password, priceCalculator, pagination
│   └── modules/
│       ├── auth/
│       ├── users/               # Profile & saved addresses
│       ├── categories/
│       ├── products/
│       ├── cart/
│       ├── wishlist/
│       ├── coupons/
│       ├── orders/
│       ├── payments/
│       ├── reviews/
│       └── admin/
└── tests/
```

### `frontend/` (Owned by Frontend Dev)
```text
frontend/
├── GEMINI.md                    # Frontend-specific Antigravity rules
├── package.json
├── vite.config.ts
├── tsconfig.json
├── src/
│   ├── api/                     # Typed API client & endpoint wrappers
│   ├── types/                   # TypeScript types matching docs/API_CONTRACT.md
│   ├── context/                 # AuthContext, CartContext
│   ├── components/              # Reusable UI (Navbar, ProductCard, CartDrawer, etc.)
│   ├── pages/                   # Home, Products, ProductDetail, Cart, Checkout, Orders, Auth, Admin
│   └── lib/                     # Currency formatter, helpers
```

---

## 4. Team Roles & Scaling (3 Members Now -> 5 Members at Hackathon)

### Current 3 Members
1. **Team Lead (You)** — `role: lead`
   - Owns `docs/`, `.agents/`, root configs, GitHub `main` protection, PR reviews, and integration testing.
2. **Backend + Database Dev** — `role: backend`
   - Owns everything inside `backend/`. Never edits `frontend/` or `docs/`.
3. **Frontend Dev** — `role: frontend`
   - Owns everything inside `frontend/`. Never edits `backend/` or `docs/`.

### Adding Members 4 & 5 During Hackathon
4. **Member 4 (Frontend Pages / Admin UI)**: Works in `frontend/src/pages/admin/` and `frontend/src/components/admin/` on separate branches (`feat/fe-admin-*`).
5. **Member 5 (QA, E2E, Seed Data & Deployment)**: Writes API/UI tests, Docker/deployment configs, demo data, and pitch walkthrough.

---

## 5. Git Branching & PR Rules

1. `main` is **protected** — no direct pushes allowed.
2. Branch naming:
   - Backend: `feat/be-<module>` or `fix/be-<issue>`
   - Frontend: `feat/fe-<page>` or `fix/fe-<issue>`
   - Docs/Lead: `docs/<topic>` or `chore/<topic>`
3. Before starting any branch: `git checkout main && git pull origin main`.
4. Before opening a PR:
   - Backend Dev runs typecheck + tests.
   - Frontend Dev runs typecheck + `npm run build`.
5. Team Lead runs the `team-lead-review` skill to verify:
   - Zero cross-folder edits (`backend` PR only touches `backend/`, `frontend` PR only touches `frontend/`).
   - `docs/API_CONTRACT.md` compliance.
   - Tests/build pass.
