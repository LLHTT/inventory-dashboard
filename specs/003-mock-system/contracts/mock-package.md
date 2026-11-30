# Contract: Mock package

`@inventory/mock-api` keeps its two entry points.

## `mock-api/browser`

`startWorker()`, as now. It also defines `window.inventoryMock`, the demo controls, used from the browser's developer tools. They exist only when the mock is loaded.

| Call | Effect |
|---|---|
| `delay(milliseconds, routeId?)` | Delays one route or all |
| `fail(errorCode, routeId?)` | Answers with that error and its status, before any other check; nothing is written |
| `clear()` | Turns delay and failure off |
| `reset()` | Removes all mock data from browser storage, including the session and settings, and reloads the page |

Delay and failure survive a reload until cleared. No call edits or deletes a single record.

## `mock-api/node`

| Export | Purpose |
|---|---|
| `server` | The MSW server with the mock's handlers, as now |
| `mock.reset()` | Empty storage and default clocks, configuration and controls |
| `mock.setNow(instant)`, `mock.advance(milliseconds)` | Set the business clock; move the elapsed clock |
| `mock.setConfig(config)` | Replace the policy, for threshold and retired-code tests |
| `mock.activityEvents()` | Read recorded activity (AC-32) |
| `mock.delay`, `mock.fail`, `mock.clear` | The demo controls |

The web test setup calls `mock.reset()` after each test.

Contract tests that need their own seed or storage build an instance from the package's internal factory, which takes storage, clocks, policy and seed.

## Demo accounts

`manager.a` and `manager.b`, documented with their shared synthetic password in `packages/mock-api/README.md`.
