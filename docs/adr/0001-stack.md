# ADR-0001: Stack — React SPA + Fastify API, TypeScript, PostgreSQL + Drizzle

**Status:** Accepted, 2026-11-28. Mantine and the React version superseded by ADR-0008.

**Context**
- The system includes the [MVP] and [LATER], so the design should aim for scaling when needed, so that [LATER] items can be added without rework.
- Store isolation (BR-40) and the append-only log (constitution II) must be enforceable and testable.
- No [MVP] requirement needs distributed components.

**Decision**
- **Shape:** a modular monolith in one pnpm monorepo: `apps/web`, `apps/api` and `packages/contracts`.
- **Web:** React + Vite + React Router + TanStack Query + Mantine.
- **API:** Fastify + Zod type provider, grouped by module (ADR-0007) with Clean layering inside (domain / application / infrastructure / http) and manual DI in one composition root.
- **Data:** PostgreSQL 16 accessed through Drizzle ORM.
- **Contracts:** Zod schemas shared by web and API.
- **Run:** `docker compose up` (db, api, web).

**Alternatives**
- **Next.js full-stack:** one deployable, but the client/server boundary is implicit and isolation would have to be repeated in every server action or route.
- **NestJS:** good module structure, but its decorators and DI container add indirection that this size of API does not need.
- **Prisma:** familiar, but its query model sits further from SQL. The shared aging projection (ADR-0004) is simpler to express with Drizzle's `sql`.
- **Spring / .NET:** a second language, so web and API could not share types and schemas.

**Consequences**
- **Positive:** one language end to end, and the request path is explicit.
- **Positive:** the API can be reused by later clients such as GM views or a DMS adapter.
- **Cost:** more wiring to write by hand than in a full-stack framework.
- **Cost:** two deployables, though both are served from the same origin through nginx.
- **Hosting later:** needs only Postgres plus two containers.
