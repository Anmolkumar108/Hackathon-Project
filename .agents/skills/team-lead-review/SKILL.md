---
name: team-lead-review
description: Audit and integration review workflow for the Team Lead before merging any developer branch into main.
---

# Team Lead Review & Merge Audit

Use this skill when reviewing a teammate's branch or PR before merging into `main`.

## 1. Check Boundary Violations
Run `git diff --name-only main...HEAD` (or inspect changed files):
- **Backend PR (`feat/be-*`)**: Every changed file MUST start with `backend/`. Reject if `frontend/` or `docs/` or `.env` is touched.
- **Frontend PR (`feat/fe-*`)**: Every changed file MUST start with `frontend/`. Reject if `backend/` or `docs/` or `.env` is touched.
- **Secrets Check**: Ensure no `.env`, `.my-role`, `node_modules/`, or `*.db` files are staged or committed.

## 2. Contract Compliance Check
Compare changed API routes / DTOs / types against `docs/API_CONTRACT.md`:
- Response envelope matches `{ success, data }` / `{ success: false, message, errorCode }`.
- Money fields use integer `*Cents` in `camelCase`.

## 3. Run Verification
- If `backend/` changed: run `npx tsc --noEmit` and `npm test` inside `backend/`.
- If `frontend/` changed: run `npx tsc --noEmit` and `npm run build` inside `frontend/`.

## 4. Output Review Summary
Report clearly:
1. Boundary check: PASS / FAIL (list any out-of-scope files)
2. Contract check: PASS / FAIL (list any mismatches)
3. Tests & build: PASS / FAIL
4. Merge recommendation: Approve / Request Changes
