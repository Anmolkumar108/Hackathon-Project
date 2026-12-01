# Team Task Board — ShopForge E-Commerce

Legend: `[ ]` Pending | `[/]` In Progress | `[x]` Done

---

## Phase 0 — Team Lead Setup (`role: lead`)
- [x] Clean workspace and create `.gitignore`, `.gitattributes`, `.editorconfig`, `README.md`, `GEMINI.md`
- [x] Write `docs/BLUEPRINT.md`, `docs/API_CONTRACT.md`, `docs/DATABASE_SCHEMA.md`, `docs/TEAM_PLAYBOOK.md`
- [x] Configure `.agents/` skills & `hooks.json` role-guard
- [x] Add `.github/pull_request_template.md` and `.github/workflows/ci-boundary-check.yml`
- [ ] Merge Leader PR (`chore/init-blueprint`) into `main` on GitHub
- [ ] Assign Phase 1 to Backend Dev (`feat/be-core-api`) and Frontend Dev (`feat/fe-premium-storefront`)

---

## Phase 1 — Backend Foundation & Core MVP (`role: backend` — ONLY `backend/`)
- [ ] **BE-01**: Initialize Node + TypeScript + Express + Prisma (`schema.prisma`, `.env.example`, `config/env.ts`, `common/errors`, `health` route)
- [ ] **BE-02**: Build `auth` & `users` modules (register, login, refresh token rotation, logout, `/me`, saved addresses)
- [ ] **BE-03**: Build `categories` & `products` modules (CRUD, search, filters, sort, pagination) + `prisma/seed.ts`
- [ ] **BE-04**: Build `cart` module (persistent cart, stock validation, subtotal/tax/shipping calculation)
- [ ] **BE-05**: Build `orders` & `payments` modules (atomic stock deduction transaction, COD + mock online payment intent/confirm/webhook, order cancel + stock restore)
- [ ] **BE-06**: Write automated API integration tests (`auth`, `products`, `cart`, `orders`)

## Phase 2 — Backend Pro Features (`role: backend` — ONLY `backend/`)
- [ ] **BE-07**: Build `coupons` module (validate & apply promo codes in cart & checkout)
- [ ] **BE-08**: Build `wishlist` module (toggle & move-to-cart flow)
- [ ] **BE-09**: Build `reviews` module (verified purchase check + auto product rating recalculation)
- [ ] **BE-10**: Build `admin` module (analytics dashboard, low-stock alerts, order status management)

---

## Phase 1 — Frontend Foundation & Core MVP (`role: frontend` — ONLY `frontend/`)
- [ ] **FE-01**: Initialize Vite + React + TypeScript + Tailwind CSS + API client (`src/api/`, `src/types/` from `docs/API_CONTRACT.md`)
- [ ] **FE-02**: Auth pages (Login, Register, AuthContext with token refresh) + Profile/Addresses page
- [ ] **FE-03**: Home & Product Catalog page (search bar, category/price/rating filters, sort, pagination)
- [ ] **FE-04**: Product Detail page (image gallery, specs, stock badge, add to cart)
- [ ] **FE-05**: Cart drawer/page + Checkout flow (address picker, coupon input, COD / Online payment modal, order confirmation)
- [ ] **FE-06**: Order History & Order Detail tracking page (with cancel order button)

## Phase 2 — Frontend Pro Features (`role: frontend` — ONLY `frontend/`)
- [ ] **FE-07**: Wishlist page & product card heart toggle
- [ ] **FE-08**: Product Reviews UI (star ratings, verified badge, submit review form)
- [ ] **FE-09**: Admin Dashboard UI (revenue stats, product/category management, order status updates, coupons)

---

## Scaling Slots (When Members 4 & 5 Join)
- [ ] **M4 (Frontend Admin / UI Polish)**: Takes `FE-08` & `FE-09` + responsive polish
- [ ] **M5 (QA / DevOps / Pitch)**: E2E smoke tests, Docker/deploy setup, demo script & presentation
