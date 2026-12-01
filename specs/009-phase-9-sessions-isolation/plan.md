# Implementation Plan: Phase 9 Sessions and Isolation

**Branch**: `phase-9-sessions-isolation` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Add sessions, the auth routes, config, the request context, store scoping, errors and logging to `apps/api`. Design: [system design](../../docs/system-design.md) §3.4, §5, §9; ADR-0002, 0003, 0006, 0012.

## Technical Context

Fastify 5 with the four plugins of ADR-0002, pinned: `@fastify/cookie` 11.1.5, `@fastify/session` 11.2.1, `@fastify/csrf-protection` 8.0.2, `@fastify/rate-limit` 11.3.0. Tests: Vitest with `app.inject`.

## Constitution Check

| Principle | How |
|---|---|
| V, XI | Default deny; user and store only from the session; scoped reads; the login lookup is the one unscoped read |
| II | Activity is inserted only |
| VI | Config answers from the policy file |
| VII | AC-22 test-first |
| X, XIII | `auth` holds login; shared holds context, scope, errors, activity port |
| XIV | No check disabled; one check added |

Result: pass.

## Project Structure

```text
apps/api/src/
  app/            server.ts, composition.ts, plugins/{authentication,errors,logging,session}.ts, config.ts
  modules/auth/   application/{login,ports}.ts, infrastructure/{accounts,sessionStore}.ts, http/routes.ts
  shared/         http/{apiError,route}.ts, requestContext.ts, activityLog.ts, db/{scope,activityLog}.ts
apps/api/test/unit/routeTable.test.ts
apps/api/test/integration/{auth,isolation,logging}.test.ts, isolationCases.ts
```

## Request order

| Step | Fastify stage |
|---|---|
| Request ID, session load | `onRequest` |
| Session required, request context, anti-forgery token | `onRequest` |
| Body parsing, input against the contract | parsing, `preValidation` |
| Sign-in limit (needs the sign-in name) | `preHandler` |

## Complexity Tracking

None.
