# Intelligent Inventory Dashboard Constitution

All principles are NON-NEGOTIABLE and apply to the MVP. Details live in `docs/domain/`.

## Core Principles

### I. Explicit aging date
Days in stock and aging MUST derive from the stored `in_stock_since` supplied by the source system. Never derive them from VIN, model year or manufacture date.
*Rationale:* transfers, unwound deals and buybacks make any inferred start date unreliable.

### II. Append-only action log
Action events MUST NOT be updated or deleted. A correction is a new event. Current state is derived from history. The only exception is the development-only database reset (BR-22), which MUST be blocked outside the development environment.
*Rationale:* managers need to see what was tried and when.

### III. Never invent vehicle data
No component or agent may fabricate, guess or default a vehicle attribute. A missing value stays missing.
*Rationale:* one wrong number can end a manager's trust in the dashboard.

### IV. Never silently drop data
Every received row MUST be stored. Every invalid or unusable value MUST be visible as a data-quality exception.
*Rationale:* hidden rows produce wrong counts that nobody can detect.

### V. Store isolation
Every request MUST be authenticated. A user MUST only read or write data of their own store.
*Rationale:* cross-store leakage is a critical defect.

### VI. Policy lives in config
The aging threshold and the action list MUST come from configuration, never from literals in logic or UI.
*Rationale:* dealerships change these without changing behaviour.

### VII. Every business rule has a test
Each [MVP] rule MUST be covered by at least one automated test that references its acceptance criterion ID.
*Rationale:* an unverified rule is an assumption.

### VIII. Smallest possible MVP
Build only items tagged [MVP]. Do not build [LATER] items. Do not block them with the design when that costs nothing now.
*Rationale:* a small working product shows more than a broad unfinished one.

## Architecture

Design detail lives in `docs/system-design.md`, decisions and rejected alternatives in `docs/adr/`.

### IX. Modular monolith on a fixed stack
The system MUST be a TypeScript modular monolith: a React single-page app and a Fastify JSON API over PostgreSQL (Drizzle ORM), with Zod contracts shared through `packages/contracts`. No microservices, queues, caches or event bus. Changing this needs a new ADR.
*Rationale:* no [MVP] requirement needs more infrastructure.

### X. Dependencies point inward
`domain` MUST be pure functions with no I/O. `domain` and `application` MUST NOT import from `infrastructure`, `http` or `cli`; `application` reaches them through ports. Each business rule has one definition, including aging (ADR-0004) and store-timezone conversion.
*Rationale:* rules stay testable and cannot drift between copies.

### XI. One store-scoped data layer
Routes and use cases MUST reach store data only through store-scoped repositories and queries. The store ID comes from the session, never from the caller. Another store's record returns 404. The only unscoped lookups are login and the cross-store audit probe, which returns no data to the caller.
*Rationale:* isolation enforced in one place cannot be forgotten per route.

### XII. Independent frontend features
A frontend feature MUST import only from `shared/` and the shared contracts, never from another feature. `app/` composes features. Only `shared/api` calls `fetch`.
*Rationale:* features can change without breaking each other.

### XIII. Explicit backend modules
The backend MUST be grouped into modules (`auth`, `inventory`, `actions`, `seed`) with layers inside each. A module MUST import another only through its public entry, in the directions given in ADR-0007, and MUST query only its own tables, except the `seed` tool.
*Rationale:* parts can later be split off without untangling them.

## Sources of Truth

- Architecture: `docs/system-design.md` and `docs/adr/`.
- Domain detail: `docs/domain/`.
- Missing or unclear rule: add it to `docs/domain/open-questions.md`. Do not invent it.

## Governance

- This constitution overrides specs, plans and tasks.
- An amendment needs a stated reason, project owner approval and a version change.
- Every spec and plan MUST check compliance with these principles.

**Version**: 1.3.0 | **Ratified**: 2026-11-27 | **Last Amended**: 2026-11-30

*1.3.0:* added principle XIII, so the backend keeps module boundaries (ADR-0007). Approved by the project owner.

*1.2.0:* added principles IX–XII, so the approved architecture binds every spec and plan. Approved by the project owner.

*1.1.0:* added the development-only reset exception to II, so seed data can be reloaded during development. Approved by the project owner.
