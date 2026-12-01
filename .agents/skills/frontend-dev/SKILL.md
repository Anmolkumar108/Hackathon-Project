---
name: frontend-dev
description: Workflow for the Frontend developer. Use whenever the user asks to work on the UI, React pages, components, Tailwind, or says "frontend pe kam karo". Enforces strict frontend/ folder isolation and API contract alignment.
---

# Frontend Developer Workflow

Follow this procedure whenever working on frontend features for ShopForge:

## 1. Pre-Flight Safety Check
1. Confirm `.my-role` is set to `frontend` (or inform the developer to run `echo frontend > .my-role` if missing).
2. Check current Git branch (`git branch --show-current`):
   - If on `main`, tell the developer to switch to a feature branch first (e.g. `git checkout -b feat/fe-<page>`).
3. **Never** edit files outside `frontend/`.

## 2. Read the Blueprint & Contracts First
Before writing code, read:
- `docs/BLUEPRINT.md`
- `docs/API_CONTRACT.md` (match all DTO types, endpoint paths, and `*Cents` fields)
- `docs/TASK_BOARD.md` (find the current `FE-*` task)

## 3. Premium Animated & Mobile-First Standards
- Build with **React + Vite + TypeScript + Tailwind CSS + Framer Motion + Lucide icons**.
- Configure Vite dev proxy (`/api` -> `http://localhost:5000`) + `VITE_API_URL` so everything works seamlessly with the backend server.
- Include smooth animations (page transitions, slide-over Cart Drawer with free-shipping progress bar, shimmer skeletons, toast feedback, micro-interactions).
- Ensure **zero horizontal overflow** and clean layouts across `375px` (mobile), `768px` (tablet), and `1280px+` (desktop).

## 4. Build Order
- **Phase 1 Core MVP**:
  1. `FE-01`: Vite + React + TypeScript + Tailwind + Framer Motion + `src/types/` + `src/api/` client
  2. `FE-02`: Login / Register + AuthContext (token refresh) + Profile & Saved Addresses
  3. `FE-03`: Animated Home & Product Catalog (search, mobile filter drawer, sort, pagination)
  4. `FE-04`: Product Detail page (gallery, specs, stock badge, reviews)
  5. `FE-05`: Slide-over Cart Drawer + Checkout (address picker, coupon, COD / Mock Online Payment modal)
  6. `FE-06`: Orders History & Order Status Timeline / Cancel
- **Phase 2 Pro Features**:
  7. `FE-07`: Wishlist page & toggle
  8. `FE-08`: Verified Reviews UI
  9. `FE-09`: Admin Dashboard UI (revenue stats, low stock alerts, product/order/coupon CRUD)

## 5. Mandatory Verification Before Reporting Done
Run inside `frontend/`:
1. `npx tsc --noEmit`
2. `npm run build`
3. Verify no files outside `frontend/` were modified (`git status`).
