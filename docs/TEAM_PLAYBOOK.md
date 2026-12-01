# Team Playbook — Copy-Paste Setup & Prompts

Use this playbook so every team member sets up in 1 minute and Antigravity builds their part cleanly without breaking anyone else's code.

---

## 1. Backend + Database Developer

### Step 1: Terminal Setup
```bash
git checkout main
git pull origin main
echo backend > .my-role
git checkout -b feat/be-core-api
```

### Step 2: Paste This Prompt in Antigravity
> `backend-dev` skill use karo aur `docs/BLUEPRINT.md`, `docs/API_CONTRACT.md`, `docs/DATABASE_SCHEMA.md` aur `docs/TASK_BOARD.md` padh kar **sirf `backend/` folder ke andar** poora E-Commerce backend build karo.
>
> - `frontend/`, `docs/`, `.agents/`, `.github/` ko bilkul touch mat karna.
> - Exact `docs/API_CONTRACT.md` ke endpoints, `camelCase` JSON keys, `*Cents` integer pricing, aur standard error format follow karna.
> - Phase 1 (`BE-01` to `BE-06`) pehle build & test karo (Express + TypeScript + Prisma + SQLite dev, `.env.example`, Zod validation, auth + refresh token rotation, addresses, categories, products + seed data, persistent cart, atomic `$transaction` orders + COD/mock online payment + webhook + cancel stock restore, integration tests).
> - Phase 1 tests pass hone ke baad Phase 2 (`BE-07` to `BE-10`) add karo (coupons, wishlist, verified reviews, admin analytics & CRUD).
> - Last me `npx prisma validate`, `npx tsc --noEmit`, `npx prisma db push`, seed script, aur `npm test` run karke verify karo.

---

## 2. Frontend Developer

### Step 1: Terminal Setup
```bash
git checkout main
git pull origin main
echo frontend > .my-role
git checkout -b feat/fe-premium-storefront
```

### Step 2: Paste This Prompt in Antigravity
> `frontend-dev` skill use karo aur `docs/BLUEPRINT.md` + `docs/API_CONTRACT.md` padh kar **sirf `frontend/` folder ke andar** ek **premium, modern, smooth-animated, aur 100% mobile-responsive (`375px` to `1440px`)** E-Commerce website (React + Vite + TypeScript + Tailwind CSS + Framer Motion + Lucide icons) build karo.
>
> - `backend/`, `docs/`, `.agents/`, `.github/` ko bilkul touch mat karna.
> - `src/types/` aur `src/api/` exact `docs/API_CONTRACT.md` ke match me hon (`VITE_API_URL` + Vite proxy `/api` -> `http://localhost:5000`).
> - Premium UI/UX: glassmorphism navbar, staggered product reveals, hover zoom, animated slide-over Cart Drawer with free-shipping progress bar, wishlist heart pop, shimmer skeletons, toast notifications.
> - Mobile-first (`375px`): slide-out mobile nav drawer, mobile filter sheet, responsive grids (`1-2` cols mobile, `3-4` cols desktop), touch-friendly buttons, sticky mobile checkout bar, zero horizontal overflow.
> - Complete all pages (`FE-01` to `FE-09`): Home, Catalog, Product Detail, Auth & Profile/Addresses, Cart & Checkout (Coupon + COD/Online payment), Orders & Cancel, Wishlist, Verified Reviews, Admin Dashboard.
> - Last me `npx tsc --noEmit` aur `npm run build` run karke verify karo.

---

## 3. Team Lead Review Flow
1. Review incoming PR using the `team-lead-review` skill.
2. Verify GitHub Actions (`PR Boundary & Build Guard`) is green.
3. Merge PR into `main` and notify teammates to run `git checkout main && git pull origin main`.
