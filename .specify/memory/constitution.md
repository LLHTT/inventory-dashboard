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

## Sources of Truth

- Domain detail: `docs/domain/`.
- Missing or unclear rule: add it to `docs/domain/open-questions.md`. Do not invent it.

## Governance

- This constitution overrides specs, plans and tasks.
- An amendment needs a stated reason, project owner approval and a version change.
- Every spec and plan MUST check compliance with these principles.

**Version**: 1.1.0 | **Ratified**: 2026-11-27 | **Last Amended**: 2026-11-27

*1.1.0:* added the development-only reset exception to II, so seed data can be reloaded during development. Approved by the project owner.
