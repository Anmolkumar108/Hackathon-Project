---
name: sync-status
description: Updates docs/TASK_BOARD.md with completed tasks and summarizes current team progress.
---

# Sync Team Progress

Use this skill when the Team Lead wants to update `docs/TASK_BOARD.md` after merging branches or checking repo status.

1. Inspect `backend/` and `frontend/` structure and recent `git log -n 10 --oneline`.
2. Update `docs/TASK_BOARD.md` checkboxes (`[x]`, `[/]`, `[ ]`) accurately based only on verified files and passing tests/builds.
3. Summarize what is complete, what is in progress, and the next recommended tasks for Backend and Frontend developers.
