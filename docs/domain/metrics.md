# Metrics

- Metrics are **instrumented, not measured**. The MVP stores their inputs. It does not calculate or report them.
- No analytics UI is in scope.
- All metrics are per store (OQ-18).
- No numeric targets exist.

## Instrumentation

| ID | Tag | Rule | Ref |
|---|---|---|---|
| MR-01 | [MVP] | Record `login` and `dashboard_view` activity events. | AC-32 |
| MR-02 | [MVP] | The seed load writes one t0 `baseline_snapshot` per store: aging count and aging value. It is the only baseline. | AC-33 |
| MR-03 | [MVP] | Every action event stores `in_stock_since_at_event`, `days_in_stock_at_event` and `threshold_at_event`, so metrics 2 and 5 stay reproducible. | AC-34 |

| Data | Entity | Metrics |
|---|---|---|
| t0 aging count and value | `baseline_snapshot` | 1 |
| Current vehicle data | `vehicle` | 1, 2, 4, 5 |
| Action time, user, aging context | `action_event` | 2, 3, 5 |
| Views and logins | `activity_event` | 3 |
| Invited managers and date | `user` | 3 |

## Definitions for later calculation

- Action metrics (2, 3, 5) have no baseline.
- Aging unit: (`vehicle.id`, `in_stock_since`).
- Action day: `days_in_stock_at_event` - (`threshold_at_event` + 1) of the unit's first event.
- Post-launch unit: aging start date on or after the t0 date. Others are "already aging at launch".
- Never-actioned units come from `vehicle` records.

## Scorecard

| # | ID | Tag | Metric | Calculation | Why later |
|---|---|---|---|---|---|
| 1 | MR-04 | [LATER] | Change in aging units versus baseline | Current aging count and value minus t0. | Instrumented only. |
| 2 | MR-05 | [LATER] | Aging units with an action within 7 days | Post-launch units with action day <= 7 / post-launch units that have such an action or more than 7 days elapsed (OQ-22). | Instrumented only. |
| 3 | MR-06 | [LATER] | Weekly active managers / invited managers | Active: at least one `dashboard_view` or action event, Monday to Sunday, store local. Invited: users created by week end (OQ-23). | Instrumented only. |
| 4 | MR-07 | [LATER] | DQ exceptions as share of lot | Vehicles not `sold` with at least one DQ code / vehicles not `sold`. Each counts once. Import exceptions reported separately (OQ-24). | Instrumented only. No history is stored. |
| 5 | MR-08 | [LATER] | Median time to first action | Median action day of actioned post-launch units. Never-actioned count beside it. Already-aging units separate (OQ-22). | Instrumented only. |

## Guardrails

| Guardrail | Tag | Verification |
|---|---|---|
| No lost actions | [MVP] | AC-26, AC-30 |
| No cross-store leakage | [MVP] | AC-23, AC-17 |
| Page load time for several thousand vehicles | [LATER] | No target defined (OQ-25). |

## Deferred

| Item | Tag | Why later |
|---|---|---|
| Metric calculations and analytics UI | [LATER] | Instrumentation is enough for the MVP. |
| Daily snapshots and trends | [LATER] | Seed data does not change over time. |
| Days in stock of sold units | [LATER] | Not in scorecard. No source defines a sale date. |
| Aging stock value trend | [LATER] | Not in scorecard. Current value is a KPI. |
| Action follow-through | [LATER] | Window undefined. Needs completion records. |
| Sessions per week, time to first aging view | [LATER] | Not in scorecard. |
| Actions per week per store | [LATER] | Not in scorecard. Derivable from `action_event`. |
| Filter usage | [LATER] | Not in scorecard. Needs filter events. |
| Data freshness report | [LATER] | No repeated sync in the MVP. |
| Disagreement rate | [LATER] | Needs a feedback feature. |
| Reconciliation accuracy | [LATER] | Needs a real DMS report. |
