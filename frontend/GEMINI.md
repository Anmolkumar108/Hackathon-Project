# Frontend Folder Rules (`frontend/`)

You are working inside the **Frontend** zone of ShopForge.

## Hard Boundaries
- You may create/edit files **ONLY inside `frontend/`**.
- **NEVER** create, edit, or delete files inside `backend/`, `docs/`, `.agents/`, or root files.
- Always read `docs/API_CONTRACT.md` before building API calls or TypeScript types.

## Engineering Standards
- **Stack**: React + Vite + TypeScript + Tailwind CSS.
- **Contract Alignment**: Match `src/types/` and `src/api/` strictly to `docs/API_CONTRACT.md` (`camelCase` keys, integer `*Cents` fields formatted in UI).
- **Parallel Work**: If a backend endpoint isn't running yet, build cleanly against typed mock fallback or environment-configured base URL (`VITE_API_URL`) without touching `backend/`.
- **UX**: Handle loading, empty, and error states cleanly on every page, and keep layouts responsive (mobile + desktop).
- **Verification**: Run `npx tsc --noEmit` and `npm run build` before finishing.
