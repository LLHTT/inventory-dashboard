# Intelligent Inventory Dashboard Constitution

All principles are NON-NEGOTIABLE and apply to the MVP. Details live in `docs/domain/`.

## Delivery Scope

This delivery MUST implement the frontend only, with a mock API standing in for the backend. The mock MUST implement the shared contracts and MUST NOT be presented as a guarantee of security or data integrity. Details live in `docs/frontend-plan.md`.

While the backend is deferred, principles apply as follows. All of them apply in full to any backend that is built.

| Principle | Applies in this delivery | Deferred with the backend |
|---|---|---|
| VII | Every criterion except those VII names as untested | Tests for AC-10, 11, 12 and 33 |
| IX | TypeScript, the React single-page app and Zod contracts in `packages/contracts`; the mock replaces the API and database | Fastify, PostgreSQL and Drizzle |
| X | Business rules are pure functions with no I/O in `packages/domain`; the TypeScript aging definition is the only one. Before the API is built, either it or the SQL projection (ADR-0004) MUST be retired | Layer import rules and ports |
| XI | The mock takes the store ID from the session, never from the caller, and returns 404 for another store's record | Store-scoped repositories and queries; the unscoped lookups |
| XIII | `packages/domain` is split into a shared folder and module folders; `inventory` and `actions` import only the shared folder and their own | Backend module entries, import directions and table ownership |

*Rationale:* the delivery is a frontend, and a mock must not be mistaken for a verified backend.

*Principles I–VI, VIII, XII and XIV are not limited by this section.*

## Core Principles

### I. Explicit aging date
Days in stock and aging MUST derive from the stored `in_stock_since` supplied by the source system. Never derive them from VIN, model year or manufacture date.
*Rationale:* transfers, unwound deals and buybacks make any inferred start date unreliable.

### II. Append-only action log
Action events MUST NOT be updated or deleted. A correction is a new event. Current state is derived from history. The only exceptions are:
- the development-only database reset (BR-22), which MUST be blocked outside the development environment;
- while the backend is deferred (see Delivery Scope), a demo control that resets all of the mock's synthetic data in browser storage. It MUST NOT edit or delete individual events, and MUST NOT exist when a real API is connected.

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

While the backend is deferred (see Delivery Scope):
- AC-10, AC-11, AC-12 and AC-33 are untested, and so are rules covered only by them. They MUST be reported as deferred and MUST NOT be faked.
- A criterion verified against the mock in place of the backend MUST be labelled as simulated.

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
A frontend feature MUST import only from `shared/` and the shared contracts, never from another feature. Each feature MUST expose a public `index.ts` and own its query keys. `app/` composes features and MUST import them only through that entry. When one feature's change affects another, `app/` MUST connect them through a callback. Only `shared/api` calls `fetch`.
*Rationale:* features can change without breaking each other.

### XIII. Explicit backend modules
The backend MUST be grouped into modules (`auth`, `inventory`, `actions`, `seed`) with layers inside each. A module MUST import another only through its public entry, in the directions given in ADR-0007, and MUST query only its own tables, except the `seed` tool.
*Rationale:* parts can later be split off without untangling them.

### XIV. Binding design system
UI MUST follow `docs/design-system/`. Checks MUST NOT be disabled to pass.
*Rationale:* a design system holds only if every change obeys it and its checks stay on.

## Sources of Truth

- Architecture: `docs/system-design.md` and `docs/adr/`.
- Domain detail: `docs/domain/`.
- Design system: `docs/design-system/`.
- Missing or unclear rule: add it to `docs/domain/open-questions.md`. Do not invent it.

## Governance

- This constitution overrides specs, plans and tasks.
- An amendment needs a stated reason, project owner approval and a version change.
- Every spec and plan MUST check compliance with these principles.

**Version**: 1.4.0 | **Ratified**: 2026-11-27 | **Last Amended**: 2026-11-30

*1.4.0:* limited delivery to the frontend with a mock API, stated how VII, IX, X, XI and XIII apply, and added principle XIV, so the delivery can comply and UI work follows one design system; added the mock data reset exception to II, so synthetic data can be restored in the mock; added public feature entries, feature-owned query keys and callbacks through `app/` to XII, so features have no hidden coupling. Approved by the project owner.

*1.3.0:* added principle XIII, so the backend keeps module boundaries (ADR-0007). Approved by the project owner.

*1.2.0:* added principles IX–XII, so the approved architecture binds every spec and plan. Approved by the project owner.

*1.1.0:* added the development-only reset exception to II, so seed data can be reloaded during development. Approved by the project owner.
