# Intelligent Inventory Dashboard Constitution

All principles are NON-NEGOTIABLE and apply to the MVP. Details live in `docs/domain/`.

## Delivery Scope

This delivery MUST build the backend and connect the delivered web app to it. Details live in `docs/backend-plan.md`.

- Sign-in uses seeded demo accounts; real authentication is out of scope (ADR-0012). Principles V and XI apply in full.
- All principles apply to a backend part from the phase that builds it. Until the web app is connected, it runs on the mock.
- The mock MUST implement the shared contracts and MUST NOT be presented as a guarantee of security or data integrity. Once the web app is connected, the mock MUST serve frontend tests only and MUST NOT be part of a production build (ADR-0013).

*Rationale:* a part is trusted only when it is built and tested, and a mock must not be mistaken for a verified backend.

## Core Principles

### I. Explicit aging date
Days in stock and aging MUST derive from the stored `in_stock_since` supplied by the source system. Never derive them from VIN, model year or manufacture date.
*Rationale:* transfers, unwound deals and buybacks make any inferred start date unreliable.

### II. Append-only action log
Action events MUST NOT be updated or deleted. A correction is a new event. Current state is derived from history. The only exceptions are:
- the development-only database reset (BR-22), which MUST be blocked outside the development environment;
- a demo control in the mock that resets all of its synthetic data in browser storage. It MUST NOT edit or delete individual events, and MUST NOT exist in a build connected to a real API.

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

- AC-10, AC-11, AC-12 and AC-33, and rules covered only by them, MUST be reported as untested until a test against the backend covers them. They MUST NOT be faked.
- A test that verifies a criterion against the mock in place of the backend MUST be labelled as simulated. Only a test against the backend verifies it for the backend.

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
`domain` MUST be pure functions with no I/O. `domain` and `application` MUST NOT import from `infrastructure`, `http` or `cli`; `application` reaches them through ports. Each business rule has one definition, including aging (ADR-0011) and store-timezone conversion.
*Rationale:* rules stay testable and cannot drift between copies.

### XI. One store-scoped data layer
Routes and use cases MUST reach store data only through store-scoped repositories and queries. The store ID comes from the session, never from the caller. Another store's record returns 404. The only unscoped lookups are login and the cross-store audit probe, which returns no data to the caller. The command-line `seed` tool, which no request can reach, writes all stores.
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

**Version**: 1.5.0 | **Ratified**: 2026-11-27 | **Last Amended**: 2026-12-01

*1.5.0:* moved delivery from the frontend to the backend, so the designed backend can be built; kept sign-in to demo accounts with V and XI in full (ADR-0012); limited the mock to frontend tests once connected (ADR-0013); restated the mock exceptions of II and VII; X names the aging definition kept (ADR-0011); XI exempts the command-line seed tool, which must write all stores. Approved by the project owner.

*1.4.0:* limited delivery to the frontend with a mock API, stated how VII, IX, X, XI and XIII apply, and added principle XIV, so the delivery can comply and UI work follows one design system; added the mock data reset exception to II, so synthetic data can be restored in the mock; added public feature entries, feature-owned query keys and callbacks through `app/` to XII, so features have no hidden coupling. Approved by the project owner.

*1.3.0:* added principle XIII, so the backend keeps module boundaries (ADR-0007). Approved by the project owner.

*1.2.0:* added principles IX–XII, so the approved architecture binds every spec and plan. Approved by the project owner.

*1.1.0:* added the development-only reset exception to II, so seed data can be reloaded during development. Approved by the project owner.
