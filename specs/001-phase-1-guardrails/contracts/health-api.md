# Contract: health route

`GET /api/health`. No session, no CSRF token, no store data.

| Status | Body | Client result |
|---|---|---|
| 200 | `{ "status": "ok" }` | Success |
| Any non-2xx | `ErrorEnvelope`, or any other body | Error |
| 200 with another body | — | Error (contract broken) |

The system design also returns 503 when the database is down and does not define that body. The client treats it as any non-2xx, and the contract adds no shape for it.

The mock answers 200. Tests force the other cases by overriding the handler. Results verified here come from the mock.

## Mock entry points

| Entry | Exports | Imported only by |
|---|---|---|
| `@inventory/mock-api/browser` | `startWorker()` | `apps/web/src/app/startMocks.ts` |
| `@inventory/mock-api/node` | `server` | `apps/web/test/setup.ts` |

The mock package's own tests import its sources directly.
