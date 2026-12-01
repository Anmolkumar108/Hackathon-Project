# ShopForge — Hackathon E-Commerce Team Blueprint

A structured, contract-first full-stack E-Commerce project built for a **3-to-5 member team** where every developer uses **Antigravity** safely without overwriting each other's code.

---

## Project Structure

```text
├── .agents/                  # Antigravity role skills & hard file-guard hooks
│   ├── hooks.json            # Blocks AI edits outside a developer's assigned folder
│   ├── scripts/role-guard.mjs
│   └── skills/
│       ├── backend-dev/      # Backend + Database workflow skill
│       ├── frontend-dev/     # Frontend UI + API integration skill
│       ├── team-lead-review/ # PR & integration audit skill for Team Lead
│       └── sync-status/      # Updates docs/TASK_BOARD.md
├── backend/                  # Owned strictly by Backend Dev (Node + TS + Prisma)
├── frontend/                 # Owned strictly by Frontend Dev (React + Vite + TS)
├── docs/                     # Owned by Team Lead (Single Source of Truth)
│   ├── BLUEPRINT.md          # Complete architecture, features & team plan
│   ├── API_CONTRACT.md       # Exact Backend <-> Frontend API contract
│   ├── DATABASE_SCHEMA.md    # Database models & relationships
│   └── TASK_BOARD.md         # Live phase-wise task tracker
├── GEMINI.md                 # Root Antigravity rules (applies to everyone)
└── .gitignore                # Protects .env, node_modules, .my-role, local DBs
```

---

## Quick Start for Each Team Member

### 1. Clone & Pull Latest `main`
```bash
git clone <your-repo-url>
cd "Code-Builder-Team -Project"
git pull origin main
```

### 2. Set Your Local Role (CRITICAL — 10 Seconds)
Create a local `.my-role` file in the project root (ignored by Git via `.gitignore`) so Antigravity's hook locks you to your assigned folder:

- **Team Lead**:
  ```bash
  echo lead > .my-role
  ```
- **Backend + Database Developer**:
  ```bash
  echo backend > .my-role
  ```
- **Frontend Developer**:
  ```bash
  echo frontend > .my-role
  ```

### 3. Always Work on a Feature Branch (Never Push Directly to `main`)
- Backend Dev: `git checkout -b feat/be-<feature-name>`
- Frontend Dev: `git checkout -b feat/fe-<feature-name>`

### 4. How to Prompt Your Antigravity Assistant
- **Backend Dev**: *"Use the `backend-dev` skill and build the Auth & Users module."* (or simply *"backend pe kaam karo — Auth module banao"*)
- **Frontend Dev**: *"Use the `frontend-dev` skill and build the Product Catalog & Cart pages."*
- **Team Lead**: *"Use the `team-lead-review` skill to review branch `feat/be-auth` before merging."*

---

## Key Documentation
- [Master Blueprint](docs/BLUEPRINT.md)
- [API Contract](docs/API_CONTRACT.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Task Board](docs/TASK_BOARD.md)
- [Team Playbook (Copy-Paste Prompts)](docs/TEAM_PLAYBOOK.md)
