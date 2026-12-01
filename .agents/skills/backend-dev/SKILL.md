---
name: backend-dev
description: Workflow for the Backend + Database developer. Use whenever the user asks to work on the backend, database, APIs, Prisma, or says "backend pe kam karo". Enforces strict backend/ folder isolation and contract compliance.
---

# Backend & Database Developer Workflow

Follow this procedure whenever working on backend features for ShopForge:

## 1. Pre-Flight Safety Check
1. Confirm `.my-role` is set to `backend` (or inform the developer to run `echo backend > .my-role` if missing).
2. Check current Git branch (`git branch --show-current`):
   - If on `main`, tell the developer to switch to a feature branch first (e.g. `git checkout -b feat/be-<module>`).
3. **Never** edit files outside `backend/`.

## 2. Read the Blueprint & Contracts First
Before writing code, read:
- `docs/BLUEPRINT.md` (architecture & feature list)
- `docs/API_CONTRACT.md` (exact endpoints, payloads, status codes, JSON envelopes)
- `docs/DATABASE_SCHEMA.md` (models & relationships)
- `docs/TASK_BOARD.md` (find the current `BE-*` task)

## 3. Build Order (Follow Phase 1 Before Phase 2)
- **Phase 1 Core MVP**:
  1. `BE-01`: Project setup (`package.json`, `tsconfig.json`, `.env.example`, Prisma `schema.prisma`, `config/env.ts`, `common/errors`, `GET /api/v1/health`)
  2. `BE-02`: `auth` + `users` (register, login, refresh token rotation, logout, `/me`, saved addresses)
  3. `BE-03`: `categories` + `products` + `prisma/seed.ts`
  4. `BE-04`: `cart` (stock-validated persistent cart + server price breakdown)
  5. `BE-05`: `orders` + `payments` (atomic transaction checkout, COD + mock online payment + webhook, cancel + stock restore)
  6. `BE-06`: Automated integration tests (`tests/`)
- **Phase 2 Pro Features**:
  7. `BE-07`: `coupons`
  8. `BE-08`: `wishlist`
  9. `BE-09`: `reviews` (verified purchase + auto-updated ratings)
  10. `BE-10`: `admin` (analytics, low stock alerts, order status & catalog CRUD)

## 4. Mandatory Verification Before Reporting Done
Run inside `backend/`:
1. `npx prisma validate` (if schema changed)
2. `npx tsc --noEmit`
3. `npm test` (or run all test scripts)
4. Verify no files outside `backend/` were modified (`git status`).
