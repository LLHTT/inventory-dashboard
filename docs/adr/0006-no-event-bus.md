# ADR-0006: No event bus in the MVP — use cases call the `ActivityLog` port

**Status:** Accepted, 2026-11-28

**Context**
- The MVP is a single process, and each domain fact has one consumer:
  - `login` and `dashboard_view` are written to `activity_event` (MR-01);
  - an action is written to `action_event`.
- No [MVP] requirement reacts to these facts anywhere else.

**Decision**
- No dispatcher, broker or outbox.
- The `Login` use case and the inventory route call `ActivityLog.record({type, userId, storeId})` directly.
- `LogAction` inserts through its repository.
- `ActivityLog` is an application port with one Postgres adapter. It is the documented seam for events later.

**Alternatives**
- **In-process typed dispatcher** (publish `UserLoggedIn`, `DashboardViewed`, `ActionLogged`): looser coupling, but it adds indirection with only one subscriber, and the flow is harder to trace.
- **Message broker or outbox:** no requirement justifies the infrastructure.

**Consequences**
- The control flow is explicit and easy to trace.
- Adding a second consumer today means editing the use case.
- **Trigger to adopt events:** a second independent consumer of the same fact, for example analytics (MR-04–08), notifications, or DMS write-back. At that point:
  - put a dispatcher behind the `ActivityLog` / repository call site;
  - add a transactional outbox if the consumer is out of process.
