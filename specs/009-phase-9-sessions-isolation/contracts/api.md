# Contracts: Phase 9

Routes, bodies and errors: [route registry](../../../packages/contracts/src/routes.ts) (`health`, `login`, `logout`, `me`, `config`). Behaviour: [backend plan](../../../docs/backend-plan.md) §5.

| Item | Value |
|---|---|
| Cookie | `sid`; `HttpOnly`, `SameSite=Lax`, `Path=/`, 8 hours rolling; `Secure` when `COOKIE_SECURE=true` |
| Token header | `x-csrf-token` |
| Request ID header | `x-request-id`, in and out |
| New settings | `SESSION_SECRET` (32 characters or more), `COOKIE_SECURE` (`true` or `false`) |
| New check | C-56: a route outside the registry, open without being allowed, or without an isolation case (`pnpm test apps/api/test/unit/routeTable.test.ts`) |
