# ADR-0010: Current action on the inventory list through a port

**Status:** Accepted, 2026-11-30. Adds to ADR-0007.

**Context**
- The inventory list shows each vehicle's current action (AR-11).
- `inventory` serves the list. `actions` owns `action_event` and the current-action rule (AR-04).
- ADR-0007 allows `actions` to import `inventory`, not the reverse, and each module queries only its own tables.

**Decision**
- `inventory` declares a `CurrentActions` port: given the store context and the vehicles of one page, return each one's current action.
- `actions` implements it with its store-scoped repository and `currentAction`, and exports it from its public entry.
- `app/composition-root.ts` passes the implementation to the `inventory` route.
- The lookup covers one page in one query. Filters, order and KPIs do not use actions.

**Alternatives**
- **`inventory` queries `action_event`:** breaks table ownership.
- **`inventory` imports `actions`:** creates a dependency cycle.
- **Move the list route to `actions`:** the list, filters and KPIs would leave their owner.
- **The web app fetches actions separately and joins them:** a second route, and joining logic in the UI.

**Consequences**
- Module import directions and table ownership are unchanged.
- The list costs one more query per page.
- A split into services turns this call into a network call, with failure handling.
- In this delivery the mock composes the same result from `packages/domain`.
