# Research: Phase 4

## R-01 Routing

- **Decision**: `react-router` 8.5.3, `BrowserRouter` with one route table rendered by `useRoutes`.
- **Rationale**: Named in system design §6; supports Node 22.22 and React 19.3. A plain table lets a test enumerate every screen.
- **Alternatives**: 7.x (older major); data router (its loaders would duplicate TanStack Query); hand-written routing (back, search parameters and redirects).

## R-02 Ending a session

- **Decision**: `app/session.tsx` owns the `QueryClient`. Sign-out, an unauthenticated answer, a new sign-in or a message from another tab cancels and clears the client, forgets the token and mounts a new client.
- **Rationale**: A late response of the old session can only reach the old client. Nothing has to enumerate keys.
- **Alternatives**: `queryClient.clear()` alone (mounted observers refetch during sign-out, and late work shares the cache).

## R-03 Unauthenticated answers

- **Decision**: `shared/api` reports code `UNAUTHENTICATED` to one listener registered by `app/`. It counts sessions and ignores reports from a request started before the current one. On `/login` the report is ignored, so the signed-in check there cannot loop. `INVALID_CREDENTIALS` is not reported. Sign-out treats `UNAUTHENTICATED` as already signed out and goes to `/login` without a return address.

## R-04 Anti-forgery token

- **Decision**: A module variable in `shared/api`, set from `/auth/me` and sent as `x-csrf-token` on every POST that has it. Sign-out is offered only once `/auth/me` has answered.

## R-05 Other tabs

- **Decision**: `BroadcastChannel` message on sign-in and on sign-out or expiry. The receiver ends its session (R-02) without sending a message.
- **Rationale**: The session is shared by the browser, so another tab could otherwise show a new manager's rows under the old header. The channel keeps nothing in storage.
- **Alternatives**: `storage` events (would require the app to write storage); comparing store IDs (responses do not carry one).

## R-06 Refresh

- **Decision**: Dashboard queries use `refetchInterval` 60 s (not in the background) and refetch on mount and focus, with `staleTime` and `gcTime` 0. TanStack Query 5 listens only to `visibilitychange`, so `app/` also forwards window `focus` to its focus manager. Retries stay off.
- **Rendering order**: failed and not fetching → error; no data yet, or failed and fetching → loading; otherwise data. A successful background refresh does not show loading.
- **Consequence**: `gcTime` 0 means going back loads the view again instead of showing cached rows. `/auth/me` is read again on the same rule, so an expired session is noticed.

## R-07 Filters and the address

- **Decision**: `useInventorySearch` reads the search parameters and validates each known one against `inventoryQuerySchema`. Selects apply at once; day entries apply 500 ms after typing stops, on blur or on Enter. Each applied change pushes one history entry and drops `page`. While `minDays` or `maxDays` is invalid it is never sent: the unfiltered view is read for the header's sync facts, and no results are shown. A number control holding text it cannot read (`validity.badInput`) shows the error, applies nothing and hides the results until it is corrected or reset.
- A repeated parameter uses its first value. Unknown parameters are not sent.

## R-08 Formatting

- **Decision**: `Intl` with the configured locale: money with the configured currency; averages and percents with at most one decimal (percent values arrive as 0–100); date-time with the store's time zone and its short name.

## R-09 Header values

- **Decision**: `SyncStatus` (inventory feature) uses the current view's query. While another view loads it keeps the last sync time, which belongs to the store, not the filter; on failure it shows nothing.

## R-10 Tests

- Screen tests render the whole app against the mock. `test/setup.ts` exports the mock controls (delay, fail, policy, clock), which keeps the rule that only that file imports the mock.
- AC-19 and AC-21 use exact data: AC-19 overrides the inventory response with the criterion's figures; AC-21 changes the mock policy to another currency and locale.
- The health screen tests become client tests (error envelope, no envelope, broken contract, network failure) and dashboard state tests.
- No new test dependency.
