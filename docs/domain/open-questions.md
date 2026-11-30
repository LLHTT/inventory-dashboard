# Open Questions

**Knowledge pack frozen on 2026-11-27.** Reopen only when system design or a spec hits a real blocker. Do not add questions that can use an assumption inside a spec.

**Blockers for system design: none.**

- `resolved`: decided by the project owner.
- `defer`: build on the temporary assumption.
- `later`: out of MVP scope.

Deciders are proposed. **PO** = project owner. **Manager** = dealership sales or used-car manager. **Data** = DMS/source data owner. **Design** = system design step.

| ID | Question | State | Resolution or temporary assumption | Decider |
|---|---|---|---|---|
| OQ-01 | Which statuses age? Are three statuses enough? | defer | BR-01 mapping. | Manager |
| OQ-02 | What format and time zone does `in_stock_since` arrive in? | defer | Seed data uses ISO 8601 dates, store local. | Data |
| OQ-03 | Does the threshold differ by store or inventory type? | defer | One value for all. | Manager |
| OQ-04 | How is the current action affected by a new stay? | resolved | AR-04, AR-05, BR-09, BR-10. | PO |
| OQ-05 | Should action history follow a vehicle between stores? | defer | No. | Manager |
| OQ-06 | How often does data sync, in what format, full or incremental? | defer | Seed data only. Seed format decided in design. | Data, Design |
| OQ-07 | What does a vehicle missing from a sync mean? | later | BR-L05. | Data |
| OQ-08 | What makes a VIN valid? Check digit, characters, letter case? | defer | 17 characters, compared as received. | Data |
| OQ-09 | Can vehicles with VIN problems be actioned? | resolved | Yes. BR-12, AR-10. | PO |
| OQ-10 | Which date formats occur? Is a future date invalid? | defer | ISO 8601 only in seed data. Future date is invalid. | Data |
| OQ-11 | Is "price" list price or cost? Are negative prices possible? | defer | List price. Negative is invalid. | Manager |
| OQ-12 | Are missing make, model or unknown inventory type exceptions? | resolved | Make/model: yes. Unknown inventory type and unreadable model year: null, raw row kept, with a code (BR-23). Empty ones: no code. | PO |
| OQ-13 | What does the list contain? | resolved | `in_stock` and `in_transit`. BR-28. | PO |
| OQ-14 | Does "age" filter mean days in stock? Range or buckets? | defer | Days in stock, min/max range. | Manager |
| OQ-15 | What exactly does each action mean? | resolved | Definitions in `actions.md`, tagged [assumption], descriptive only. | PO |
| OQ-16 | Can actions be logged on non-aging vehicles? | defer | No. | Manager |
| OQ-17 | Does "No Action" count as an action? | defer | Yes. | Manager |
| OQ-18 | Is success measured per store or across the group? | defer | Per store. | PO, Manager |
| OQ-19 | Must action metrics survive changes of `in_stock_since`? | resolved | MR-03. | PO |
| OQ-20 | Which login method, session length and lockout rules? | defer | Decided in system design. | Design, PO |
| OQ-21 | What is the baseline? | resolved | One t0 snapshot. MR-02. | PO |
| OQ-22 | How are metrics 2 and 5 counted for edge cases? | defer | As in `metrics.md`. Calculation is [LATER]. | PO |
| OQ-23 | What is an active manager and a week? | defer | One view or action. Monday to Sunday, store local. | PO |
| OQ-24 | What is the denominator and exception set for metric 4? | defer | All vehicles not `sold`, all BR-23 codes. | PO |
| OQ-25 | What are the vehicle volume and load time targets? | defer | Several thousand vehicles. No time target. | PO, Design |
| OQ-26 | What is the action follow-through window? | defer | Not measured. | Manager |
| OQ-27 | How are stale statuses detected? | defer | Not detected. | Data, Manager |
| OQ-28 | Which currency, number and date formats apply? | defer | One configured set per deployment. | PO |
| OQ-29 | What data is used for the demo, and who provides it? | defer | Synthetic, created by the project, labelled, covers the acceptance-test edge cases. | PO |
| OQ-30 | How does a manager reach the history of a sold vehicle? | later | BR-L14. Data is retained. | PO |
