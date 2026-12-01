# Backend Folder Rules (`backend/`)

You are working inside the **Backend + Database** zone of ShopForge.

## Hard Boundaries
- You may create/edit files **ONLY inside `backend/`**.
- **NEVER** create, edit, or delete files inside `frontend/`, `docs/`, `.agents/`, `.github/`, or root files.
- Always read `docs/API_CONTRACT.md` and `docs/DATABASE_SCHEMA.md` before implementing any module.

## Engineering Standards
- **Language**: TypeScript (strict mode).
- **Money**: Store and return all prices/totals as integer minor units (`priceCents`, `totalCents`, etc.) — never floats.
- **Validation**: Validate every request `body`, `query`, and `params` with Zod.
- **Responses**: Return the exact envelope from `docs/API_CONTRACT.md` (`{ success, message?, data }` and `{ success: false, message, errorCode, details? }`).
- **Database Integrity**: Wrap checkout/order creation and cancellation stock updates in `prisma.$transaction`.
- **Security**: Hash passwords with `bcryptjs`, hash refresh tokens before storing, never log secrets, and never commit `backend/.env` (only `backend/.env.example`).
- **Testing**: Write/run automated tests for every module you build and ensure `npx tsc --noEmit` passes.
