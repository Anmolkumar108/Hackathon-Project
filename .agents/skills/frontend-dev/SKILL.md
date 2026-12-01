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

## 3. Build Order
- **Phase 1 Core MVP**:
  1. `FE-01`: Vite + React + TypeScript + Tailwind + `src/types/` + `src/api/` client
  2. `FE-02`: Login / Register + AuthContext + Profile & Addresses
  3. `FE-03`: Home & Product Catalog (search, filters, sort, pagination)
  4. `FE-04`: Product Detail page
  5. `FE-05`: Cart + Checkout (address selection, coupon, COD / Online mock payment)
  6. `FE-06`: Orders History & Order Tracking / Cancel
- **Phase 2 Pro Features**:
  7. `FE-07`: Wishlist
  8. `FE-08`: Reviews & Ratings UI
  9. `FE-09`: Admin Dashboard UI

## 4. Mandatory Verification Before Reporting Done
Run inside `frontend/`:
1. `npx tsc --noEmit`
2. `npm run build`
3. Verify no files outside `frontend/` were modified (`git status`).
