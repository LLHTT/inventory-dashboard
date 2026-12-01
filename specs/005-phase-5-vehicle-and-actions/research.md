# Research: Phase 5 Vehicle and Actions

## R-01 One request per submission

- **Decision**: The submit handler returns while `queryClient.isMutating` for this vehicle's key is above zero. The button, choice and note are disabled from the same state (`useIsMutating`).
- **Rationale**: The mutation is marked pending synchronously when started, while the re-render that disables the button comes later. The mutation cache also outlives the screen, so the rule holds after leaving and returning.
- **Alternatives**: The disabled attribute alone (a second event can arrive before the re-render); a ref (forgotten on remount).

## R-02 After a save

- **Decision**: Options-level `onSuccess` calls `onActionLogged`, then returns the invalidation of this vehicle's query, so the form stays disabled until history is current. The form is cleared then.
- **Rationale**: Options callbacks run even if the screen was left. A read in flight is cancelled before the invalidation, because invalidation alone keeps the first read of a newly opened screen. The save's state is read from the mutation cache, so a screen opened during or after a save shows how it ended, once. After a failure the form also waits for the read. A screen hidden by a failed session check uses React `Activity`, which keeps its state and stops its requests. No response is written into the cache by hand.
- **Note**: Inventory queries are dropped when the dashboard leaves the screen (`gcTime: 0`), so the dashboard reads again on return anyway. The callback stays (constitution XII) and is tested directly, because no screen test could tell it is missing.

## R-03 Failed saves

- **Decision**: A refusal with a known code is "not saved". No answer, `INTERNAL`, any 5xx, or an unreadable answer is "may have been saved". Both read the vehicle again; `INVALID_ACTION_CODE` also reads the configuration again. No retry.
- **Rationale**: Without an idempotency key (A-11), only the history can settle an unknown outcome.
- **Not done**: No client time limit on a save. A request that never answers keeps the form disabled until the browser gives up; a time limit would invite a duplicate.

## R-04 Where the draft lives

- **Decision**: The choice, note and save result are held above the loading and error region, keyed by vehicle ID.
- **Rationale**: A failed refresh replaces the vehicle data with an error (BR-17 pattern) and must not discard typed text (FR-016). A save message must stay when the form is removed.
- A chosen action that is no longer offered counts as not chosen; the note stays.

## R-05 Vehicle address

- **Decision**: An ID that is not in the contracted form (UUID) shows "Vehicle not found" without a request. A `NOT_FOUND` answer shows the same view.
- **Rationale**: Path text such as `..` must not turn into a request to another route.

## R-06 Navigation

- **Decision**: `app/` owns both directions. It gives the inventory table a function that returns the target and carries the current query text as history state. The vehicle page builds `/` plus that text for its back link, and only text starting with `?` is used.
- **Rationale**: Features hold no route knowledge, and the back link cannot leave the app.
- **Alternatives**: Filters in the vehicle address (they are not part of the vehicle); `navigate(-1)` (wrong after a direct visit or reload).

## R-07 Link component

- **Decision**: `TextLink` in the design system, wrapping the router link, with `to`, `state` and text. No variants.
- **Rationale**: Navigation needs a real link; a styled link in a feature would be a second way to style (DS-07). ADR-0008 allows project components, so no new ADR.

## R-08 Dates and labels

- **Decision**: A date without time is formatted as UTC midnight in UTC, so every browser shows the same day. Event times use the existing date-time formatter with the store zone. Status, VIN mark and inventory type labels move to `shared/vehicle`.

## R-09 Focus and announcements

- **Decision**: A status area that is always present receives focus on submission and announces "Saving…" and "Action saved.". Failures use the alert view.
- **Rationale**: Disabling the focused button would drop focus.
