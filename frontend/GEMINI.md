# Frontend Folder Rules (`frontend/`)

You are working inside the **Frontend** zone of ShopForge.

## Hard Boundaries
- You may create/edit files **ONLY inside `frontend/`**.
- **NEVER** create, edit, or delete files inside `backend/`, `docs/`, `.agents/`, `.github/`, or root files.
- Always read `docs/API_CONTRACT.md` before building API calls or TypeScript types.

## Engineering & UI/UX Standards
- **Stack**: React + Vite + TypeScript + Tailwind CSS + Framer Motion + Lucide icons.
- **Contract Alignment**: Match `src/types/` and `src/api/` strictly to `docs/API_CONTRACT.md` (`camelCase` keys, integer `*Cents` fields formatted in UI). Configure Vite proxy (`/api` -> `http://localhost:5000`) and `VITE_API_URL`.
- **Premium Animated UX**:
  - Clean modern luxury storefront design with cohesive palette, crisp typography, glassmorphism navbar, and subtle elevation.
  - Smooth page transitions, staggered product card reveals, hover image zoom, animated slide-over Cart Drawer, wishlist heart micro-animations, toast feedback, and shimmer skeleton loaders.
- **100% Mobile-Responsive (`375px` to `1440px`)**:
  - Mobile slide-out nav drawer + responsive search bar.
  - Mobile filter drawer/sheet for catalog filters.
  - Touch-friendly controls (`>= 44px`), sticky mobile checkout/CTA bar where helpful, and zero horizontal overflow (`overflow-x-hidden`).
- **Parallel Work**: If a backend endpoint isn't running yet, build cleanly against `docs/API_CONTRACT.md` without touching `backend/`.
- **Verification**: Run `npx tsc --noEmit` and `npm run build` before finishing.
