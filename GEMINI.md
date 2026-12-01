# Team Antigravity Rules — ShopForge E-Commerce

You are working inside a multi-developer team repository. Follow these rules strictly on every task.

## 1. Strict Role & Folder Ownership
Check `.my-role` in the repository root (if present) and honor the developer's assigned role:

- **`backend` role**:
  - Allowed to create/edit files **ONLY** inside `backend/`.
  - **MUST NOT** create, modify, or delete any file in `frontend/`, `docs/`, `.agents/`, `.github/`, or root config files.
  - May **READ** `docs/BLUEPRINT.md`, `docs/API_CONTRACT.md`, `docs/DATABASE_SCHEMA.md`, and `docs/TASK_BOARD.md` as reference.
  - If asked to edit `frontend/` or change the API contract, STOP and tell the developer to ask the Team Lead first.

- **`frontend` role**:
  - Allowed to create/edit files **ONLY** inside `frontend/`.
  - **MUST NOT** create, modify, or delete any file in `backend/`, `docs/`, `.agents/`, `.github/`, or root files.
  - May **READ** `docs/BLUEPRINT.md`, `docs/API_CONTRACT.md`, and `docs/TASK_BOARD.md` as reference.
  - If an API endpoint or field is missing/wrong, use typed mock data or STOP and ask the Team Lead to update `docs/API_CONTRACT.md` — never edit `backend/`.

- **`lead` role** (Team Lead):
  - Owns root config, `.agents/`, `docs/`, PR reviews, branch merges, and cross-module integration fixes.
  - Still prefers creating PRs/reviews rather than silently overwriting feature work in `backend/` or `frontend/`.

If `.my-role` is missing, ask the user which role they are (`lead`, `backend`, or `frontend`) and suggest writing it to `.my-role` before editing any code.

## 2. Contract-First Integration
- `docs/API_CONTRACT.md` is the **Single Source of Truth** between Backend and Frontend.
- Backend must match the exact endpoint paths, HTTP methods, request bodies, status codes, and JSON response envelopes defined there.
- Frontend must consume those exact contracts.
- Never silently invent incompatible field names (e.g., `product_id` vs `productId` — always use `camelCase` JSON keys as specified in `docs/API_CONTRACT.md`).

## 3. Git & Safety Discipline
- Never commit `.env`, `.my-role`, `node_modules/`, `dist/`, or local SQLite database files.
- Never run destructive Git commands (`git reset --hard`, `git push --force`) without explicit user confirmation.
- Never work directly on `main` for feature development — remind the developer to create or stay on a `feat/be-*` or `feat/fe-*` branch.

## 4. Verification Before Finishing
- **Backend changes**: Run typecheck (`tsc --noEmit`), tests, and verify server startup/seed cleanly.
- **Frontend changes**: Run typecheck (`tsc --noEmit`) and production build (`npm run build`) cleanly.
