# Contract: Checks C-33 to C-38

Each has a case in `quality/violations/cases.js`. Every finding starts with the check ID and names the route, file, test or key.

| ID | Enforced by | Command | Deliberate violation | Expected finding |
|---|---|---|---|---|
| C-33 | Test: every route that needs a session has an isolation case | `pnpm test` | Add a route to the registry and the handlers only | The route ID |
| C-34 | Test: handlers and registry match by method and path | `pnpm test` | Add a registry route with no handler, and a handler with no route | Both paths |
| C-35 | Test: only GET and POST; the POST routes are `login`, `logout`, `logAction` | `pnpm test` | Add a `DELETE` route and handler | The method and path |
| C-36 | `ac-coverage.js`: a test name for a simulated criterion contains `(simulated)` | `pnpm check:ac` | A test named for AC-22 without the label | `AC-22` and the file |
| C-37 | dependency-cruiser: `domain` imports only itself | `pnpm arch` | A rule that imports the mock, and one that imports the app | Rule name and each file |
| C-37 | ESLint: no clock, storage, network or randomness in `domain/src` | `pnpm lint` | A rule using `Date.now`, `new Date()`, `localStorage`, `fetch` and `Math.random` | Each line |
| C-38 | Test: the configuration file parses | `pnpm test` | Remove `currency`; set the threshold to `-1` | Both keys |

Simulated criteria (frontend plan §6): AC-09, 14, 17, 22–25, 28, 30, 32, 34. The list sits beside `DEFERRED` in `ac-coverage.js`. A title reads `AC-22: (simulated) …`. Later phases' UI tests for these criteria carry the label too.
