# Action Vocabulary

Source documents give the action names only. Every definition is tagged [assumption] (OQ-15).

## Actions [MVP]

| Code | Label | Definition [assumption] |
|---|---|---|
| `PRICE_REDUCTION_PLANNED` | Price Reduction Planned | The manager intends to lower the price. The price has not been changed by this action. |
| `WHOLESALE_CANDIDATE` | Wholesale Candidate | The manager is considering selling the vehicle wholesale. |
| `TRANSFER_TO_ANOTHER_STORE` | Transfer to Another Store | The manager proposes moving the vehicle to another store. |
| `PROMOTION_MARKETING_PUSH` | Promotion/Marketing Push | The manager proposes extra promotion of the vehicle. |
| `HOLD_FOR_CUSTOMER` | Hold for Customer | The manager records that the vehicle is to be held for a customer. |
| `UNDER_REVIEW` | Under Review | The manager has seen the vehicle and has not decided. |
| `NO_ACTION` | No Action | The manager decided to take no action. |

## Rules

| ID | Tag | Rule | Ref |
|---|---|---|---|
| AR-01 | [MVP] | Only active codes from configuration can be logged. Free text goes in `note` and never replaces a code. | AC-24 |
| AR-02 | [MVP] | The application accepts an action only on a vehicle that is aging at write time. Seeded history is exempt (BR-21). | OQ-16, AC-25 |
| AR-03 | [MVP] | Each log creates one new event. Earlier events are unchanged. The same code can be logged again. | AC-26 |
| AR-04 | [MVP] | Current action = latest event whose store-local `created_at` date is on or after `vehicle.in_stock_since`. If none, or `in_stock_since` is null, there is no current action. | AC-08, AC-26 |
| AR-05 | [MVP] | History shows action, note, user and timestamp for every event, also when the vehicle is not aging. Events dated before `in_stock_since` stay in history, labelled "previous stay". UI for sold vehicles is [LATER] (BR-L14). | AC-08, AC-27 |
| AR-06 | [MVP] | An action never changes vehicle data and never triggers a transfer, price change or status change. | AC-28 |
| AR-07 | [MVP] | `NO_ACTION` and `UNDER_REVIEW` are logged actions like any other. | OQ-17, AC-34 |
| AR-08 | [MVP] | A retired code cannot be logged. Its past events still display with their label. | AC-29 |
| AR-09 | [MVP] | Definitions are descriptive only. No action has extra required fields or side effects. Example: "Price Reduction Planned" needs no price. | AC-28 |
| AR-10 | [MVP] | An aging vehicle with a missing, invalid or duplicate VIN can be given an action. The event references `vehicle.id`. | AC-31 |
| AR-11 | [MVP] | The inventory list shows each vehicle's current action (AR-04) by label, and nothing when there is none. It does not filter or order by it (BR-29, BR-31). | AC-35, AC-36 |

## Deferred

| Item | Tag | Why later |
|---|---|---|
| Mark an action completed | [LATER] | Follow-through window undefined. |
| Edit action list in the UI | [LATER] | Configuration is enough. |
| Actions on non-aging vehicles | [LATER] | The requirement covers aging vehicles only. |
| Bulk logging | [LATER] | Not requested by any source. |
