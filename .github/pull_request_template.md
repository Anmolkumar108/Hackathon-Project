## Summary
<!-- Briefly describe what this PR builds or fixes -->

## Role & Branch Check
- [ ] My role (`backend` / `frontend` / `lead`)
- [ ] Branch name follows convention (`feat/be-*`, `feat/fe-*`, `fix/be-*`, `fix/fe-*`, `docs/*`, `chore/*`)
- [ ] I touched **ONLY** my assigned folder (`backend/` OR `frontend/` — or root/`docs/` for Team Lead)

## Contract & Safety Checklist
- [ ] Checked `docs/API_CONTRACT.md` (no undocumented endpoint or field name changes)
- [ ] No `.env`, `.my-role`, `node_modules/`, or `*.db` files included
- [ ] Backend changes: `npx tsc --noEmit` and `npm test` pass
- [ ] Frontend changes: `npx tsc --noEmit`, `npm run build`, and mobile (`375px`) view verified
