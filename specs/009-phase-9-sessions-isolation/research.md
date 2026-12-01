# Research: Phase 9

| # | Decision | Why | Rejected |
|---|---|---|---|
| R1 | Route options come from the contract registry through one helper | Method, path, session, token and schemas have one definition | A type provider (spec A-01) |
| R2 | Session and token checks in `onRequest` | A broken body must not be answered before the session check | `preHandler` |
| R3 | Own session store on the `session` table | ADR-0002 | A store package |
| R4 | A wrong name still verifies a password against a fixed hash | Both refusals take similar time | Early return |
| R5 | The error serializer logs the driver's message and stack, never Drizzle's | A query error repeats its values, which hold session IDs and hashes | Default serializer |
| R6 | The route-table check runs without a database | It joins `pnpm check`; plan §7 "static first" | Integration only |
| R7 | An incoming `x-request-id` is reused only if short and plain | It is written to logs and answers | Any value |
