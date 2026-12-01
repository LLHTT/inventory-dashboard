# ADR-0007: Backend grouped by module, one process

**Status:** Accepted, 2026-11-30. Domain placement changed by ADR-0009. Current-action lookup added by ADR-0010. The shared aging definition is in the domain (ADR-0011).

**Context**
- The backend is one process (ADR-0001). A later split into services should not start with untangling code grouped only by layer.
- No [MVP] requirement needs separate services or an event bus (ADR-0006).

**Decision**
- Modules `auth`, `inventory`, `actions` and `seed` under `apps/api/src/modules/`, each holding only the layers it needs.
- Other modules import only from a module's `index.ts`. Dependencies are one-way: `actions` → `inventory`, `auth`; `seed` → `inventory`, `auth`; `auth` and `inventory` import no other module.
- Each module owns its tables and queries only those. Exceptions: the `seed` tool writes all tables, and foreign keys cross modules.
- `shared/` stays small: config, clock, store-date functions, `RequestContext`, the store-scoping base, `ActivityLog`, the database schema.
- A lint rule enforces the import rules.

**Alternatives**
- **Layers only:** less structure, but later extraction is harder.
- **Services with an event bus now:** adds deployment, data ownership and failure handling that nothing requires.

**Consequences**
- Same runtime, with visible lines to split along.
- Some calls go through a module entry where a direct query would be shorter.

**Trigger to split:** a module needs to scale or deploy independently, or a separate team takes it over.

| A split would have to change | Work |
|---|---|
| One database, cross-module foreign keys | Give each service its data; drop those keys |
| `LogAction` reads aging state in-process | Network call or local copy, with failure handling |
| One `agingProjection` | `inventory` owns it; others ask |
| In-process `RequestContext` | Each service verifies identity (gateway or tokens) |
| `ActivityLog` writes directly | Publish an event behind the same port |
