# Implementation Plan: Phase 12 Connect and Release

**Branch**: `phase-12-connect-release` | **Date**: 2026-12-01 | **Spec**: [spec.md](spec.md)

## Summary

Switch the web app to the API, keep the mock for tests, add the containers and the smoke test. Design: [system design](../../docs/system-design.md) §3.2, §7; ADR-0013.

## Constitution Check

| Principle | How |
|---|---|
| II | No mock control exists in a production build |
| V | The proxy is the only one trusted; ports bound to this machine |
| IX | Three containers, no new service |
| XIII, XIV | No check disabled; one added |
| Delivery scope | The mock serves frontend tests only and is not in a production build |

Result: pass.

## Project Structure

```text
apps/web/.env.mock (replaces .env), vite.config.ts      mock mode and the development proxy
scripts/checks/production-build.js, tests               check C-57
scripts/smoke.js, playwright.smoke.config.ts            smoke test
apps/web/e2e/smoke/journeys.spec.ts                     J1 and J2
docker/{api.Dockerfile,api-start.sh,web.Dockerfile,nginx.conf}, .dockerignore, docker-compose.yml
.github/workflows/ci.yml                                job smoke
```
