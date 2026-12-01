# Quickstart: Phase 9

Prerequisites: [Phase 8 quickstart](../008-phase-8-database-seed/quickstart.md) steps 1–2; `.env` from `.env.example`; `pnpm --filter api start`.

| # | Step | Expected |
|---|---|---|
| 1 | `curl -i :3000/api/config` | 401 envelope, `x-request-id` |
| 2 | Sign in as `manager.a`, keeping cookies | 200, `sid` cookie |
| 3 | `GET /api/auth/me`, `GET /api/config` | 200; token present; no threshold literal beyond config |
| 4 | Logout without, then with, the token | 403, then 204; `me` is 401 |
| 5 | Six wrong sign-ins | The sixth is 429 |
| 6 | Search the API log for the password, cookie and token | No match |
