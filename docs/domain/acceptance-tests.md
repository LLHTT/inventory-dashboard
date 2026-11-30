# Acceptance Tests

All [MVP]. IDs are stable from the first commit: never renumber, only append. Retire with a "RETIRED: <reason>" stub.
Defaults unless stated: threshold 90, authenticated manager of store A, vehicle in store A with status `in_stock`.
"N days ago" is measured in the store's calendar dates.

## Aging

**AC-01** (BR-06, BR-29, BR-30)
Given vehicles with `in_stock_since` 91 and 10 days ago, and the 91-day one has the most days in stock
When the manager opens the dashboard
Then the 91-day vehicle is shown as aging and is first in the list.

**AC-02** (BR-04, BR-08)
Given a vehicle with `in_stock_since` D
When viewed on date D
Then days in stock is 0 and aging start date is D + 91.

**AC-03** (BR-05)
Given two stores with different `timezone` values whose local dates differ at the same instant, each with a vehicle with the same `in_stock_since`
When the single days-in-stock function is called for each at that instant
Then each result uses its own store's date and the results differ by the date difference.

**AC-04** (BR-06)
Given a vehicle with `in_stock_since` 90 days ago
When the dashboard is shown
Then it is not aging.

**AC-05** (BR-07)
Given a vehicle at 75 days
When the configured threshold changes from 90 to 60, with no code change
Then the vehicle is aging and aging KPIs include it.

**AC-06** (BR-01, BR-02, BR-28)
Given one vehicle for each of the 7 source statuses, all at 100 days
When the data is loaded and the dashboard is shown
Then available, in reconditioning and on hold are aging
And in transit is listed but not aging
And sold pending delivery, sold and wholesaled are neither listed nor aging
And each record keeps its `source_status`.

**AC-07** (BR-03)
Given a row with an unrecognised source status at 100 days
When it is loaded
Then it is not aging and appears in the DQ panel with `UNKNOWN_STATUS`.

**AC-08** (BR-09, BR-10, BR-21, AR-04, AR-05)
Given a vehicle with `in_stock_since` 100 days ago and one seeded action event created 200 days ago
When the vehicle is viewed
Then there is no current action and the event is in history labelled "previous stay"
And when a new action is logged, it is the current action and the old event keeps its label.

**AC-09** (BR-11)
Given the same VIN in stores A and B, with action history on the store A record
When manager B views their record
Then it is a separate record with no history from store A.

## Data loading

**AC-10** (BR-16, BR-17)
Given an empty database
When a seed load fails partway
Then no data is written
And after a successful load completing at time T, "last synced at" shows T.

**AC-11** (BR-19)
Given a non-empty database
When the seed loader runs
Then it refuses and changes nothing.

**AC-12** (BR-22)
Given a loaded database
When the reset command runs with the environment set to development
Then the database is empty and the seed loader succeeds
And when it runs with any other environment value, or none, it refuses and changes nothing
And no application interface can trigger it.

## Data quality

**AC-13** (BR-13, BR-23, BR-25)
Given one record for each BR-23 code
When the DQ panel is opened
Then each record appears with its code or codes, and VIN codes match `vin_flag`.

**AC-14** (BR-15, BR-24, BR-25, BR-18, BR-20)
Given seed data of 10 rows for one store, one unparseable and one naming another store
When it is loaded
Then 8 vehicle records and 2 import exceptions exist, both exceptions are in the DQ panel, the `sync_run` counts reconcile, and the seed data is labelled synthetic.

**AC-15** (BR-26, BR-27)
Given a row whose date matches no configured format and whose price is 0
When it is loaded
Then `in_stock_since` and `list_price` are null, raw values are kept, and both codes are raised.

**AC-16** (BR-06, BR-23)
Given a vehicle with null `in_stock_since`
When the dashboard is shown
Then it is in the DQ panel and not in the aging count.

**AC-17** (BR-14)
Given one VIN that appears once in store A and once in store B
When the data is loaded and each manager uses the dashboard
Then neither record is flagged `duplicate`
And nothing shows that the VIN exists in the other store.

## List and KPIs

**AC-18** (BR-31, BR-32)
Given vehicles of several makes, models and days in stock
When the manager filters by one make, one model and a days range
Then only matching rows are shown and all KPIs reflect only those rows.

**AC-19** (BR-33 to BR-36, BR-38)
Given 4 `in_stock` vehicles: days 100 (price 20000), days 120 (no price), days 20 (price 10000), no date; and 1 `in_transit` vehicle: days 200 (price 5000)
When KPIs are shown
Then aging count is 2, aging value is 20000 with 1 aging vehicle lacking a price, average days is 80, "% of lot aging" is 50%
And the DQ count shown next to the percentage is 1.

**AC-20** (BR-36)
Given filters that match no vehicle
When KPIs are shown
Then counts are 0 and percent and average show no value.

**AC-21** (BR-37)
Given a configured currency and display format
When prices and KPIs are shown
Then they use that configuration.

## Access

**AC-22** (BR-39)
Given no valid session (never logged in, or logged out)
When any data is requested or an action is submitted
Then no data is returned and nothing is written.

**AC-23** (BR-40 to BR-42)
Given manager A of store A and manager B of store B
When manager A uses the list, filters, KPIs, DQ panel and history, or directly requests or writes to a store B record by its ID
Then no store B data is returned and nothing is written to store B
And the same holds for manager B against store A.

## Actions

**AC-24** (AR-01)
Given a code that is not in configuration, or only a note
When it is submitted
Then it is rejected and no event is created.

**AC-25** (AR-02)
Given an `in_stock` vehicle that is not aging, an `in_transit` vehicle and a `sold` vehicle
When an action is submitted for each
Then each is rejected.

**AC-26** (AR-03, AR-04)
Given an aging vehicle with a current action "Under Review"
When the manager logs "Price Reduction Planned"
Then two events exist, the first is unchanged, and current action is "Price Reduction Planned".

**AC-27** (AR-05)
Given a listed vehicle that is not aging and has events, and a sold vehicle with events
When the listed vehicle's history is viewed
Then every event shows action, note, user and timestamp
And the sold vehicle's events are still stored.

**AC-28** (AR-06, AR-09)
Given an aging vehicle
When "Transfer to Another Store" or "Price Reduction Planned" is logged with only the action code
Then it is accepted, and no vehicle field and no other record changes.

**AC-29** (AR-08)
Given a past event whose code is now inactive
When the vehicle is viewed
Then the event shows its label and the code is not offered for logging.

**AC-30** (constitution II)
Given an existing action event
When an update or delete is attempted through any application interface
Then it is not possible.

**AC-31** (BR-12, AR-10)
Given aging vehicles with a missing VIN, an invalid VIN, and two sharing a duplicate VIN
When an action is logged on each of the first, the second and one duplicate
Then each is accepted and references that `vehicle.id`
And the other duplicate has no new event.
(An aging vehicle with an invalid or duplicate VIN can still be given an action.)

**AC-35** (AR-11, AR-04, AR-08)
Given four listed vehicles: an aging one with two events in the current stay, an aging one with only a "previous stay" event, an aging one with no event, and a non-aging one with an event in the current stay
When the manager opens the dashboard
Then the first shows the label of its latest event, the second and third show no current action, and the fourth shows the label of its event
And a label whose code is now inactive is still shown.

**AC-36** (AR-11, AR-06)
Given an aging vehicle shown in the list with current action "Under Review"
When the manager logs "Price Reduction Planned" and returns to the dashboard
Then the vehicle's row shows "Price Reduction Planned" without a page reload
And the list order and KPIs are unchanged.

## Metric instrumentation

**AC-32** (MR-01)
Given a manager logs in and views the dashboard
When activity is read
Then `login` and `dashboard_view` events exist with user, store and time.

**AC-33** (BR-18, MR-02)
Given a successful seed load
When time passes, the threshold changes or actions are logged
Then each store still has exactly one baseline snapshot with the aging count, aging value and threshold of load time.

**AC-34** (MR-03, AR-07)
Given an aging vehicle
When `NO_ACTION` is logged and the threshold later changes
Then the event keeps the `in_stock_since_at_event`, `days_in_stock_at_event` and `threshold_at_event` of write time.
