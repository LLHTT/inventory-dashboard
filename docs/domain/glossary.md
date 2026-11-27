# Glossary

Definitions only. Rules are in `business-rules.md`.

## Vehicle
| Term | Meaning |
|---|---|
| Vehicle ID | `vehicle.id`. Internal surrogate key. |
| VIN | Vehicle Identification Number. 17 characters. Globally unique vehicle identifier in the real world, but can be missing, invalid or duplicated in data. Position 10 encodes model year. |
| VIN flag | Validity of a stored VIN: `valid`, `missing`, `invalid`, `duplicate`. |
| WMI | First 3 characters of a VIN. Identifies manufacturer and region. |
| vPIC | NHTSA VIN decoder API. Fills make, model, trim, body style, engine. [LATER] |
| Stock number | Dealership internal ID. Can be reused or changed. Not a key. |
| Model year | Year designation of the vehicle. Unrelated to aging. |
| Inventory type | `new`, `used`, `cpo`, `demo` or `wholesale`. |
| CPO | Certified pre-owned. An inventory type. |
| Demo | An inventory type. Sources give no further definition. |
| Wholesale | An inventory type. Distinct from source status `wholesaled` and action `WHOLESALE_CANDIDATE`. |

## Status and time
| Term | Meaning |
|---|---|
| Source status | Condition/status value received from the source: in transit, in reconditioning, available, on hold, sold pending delivery, sold, wholesaled. |
| Status | Normalised value: `in_stock`, `in_transit`, `sold`. |
| Unsold | Status `in_stock` or `in_transit`. |
| Lot | A store's vehicles with status `in_stock`. |
| `in_stock_since` | Date the vehicle entered this store's inventory, as set by the source. |
| Days in stock | Days since `in_stock_since`. "Age" in this project means this. |
| Vehicle age | Model year relative to today. Not used. |
| Aging | An in-stock vehicle whose days in stock exceed the threshold. |
| Aging threshold | Configured number of days. Initial value 90. |
| Aging start date | First date on which a vehicle is aging. |

## Business
| Term | Meaning |
|---|---|
| Dealer group | Organisation that can have several stores. |
| Store | One dealership location. The scope for data and permissions. "Dealership" means store here. |
| Manager | General sales manager or used-car manager. Primary user. Reviews daily or weekly. |
| Floor plan | Financing of inventory. Interest grows with time in stock. |
| Depreciation, holding costs | Costs that grow with time in stock. With floor plan interest, the reason aging matters. |
| List price | Asking price of a vehicle. |
| Invoice / internal cost | The dealership's cost figure. [LATER] |
| Holdback | Pricing term listed in sources without definition. [LATER] |
| Gross margin | Pricing margin measure. [LATER] |

## System
| Term | Meaning |
|---|---|
| DMS | Dealer Management System. Source of truth in real operation. Exports in batch or via API. |
| Seed data | Synthetic data loaded once into an empty database. |
| Sync run | Record of one load of a store's inventory. |
| Last synced at | Completion time of the store's load. |
| Data-quality (DQ) exception | A detected problem in received data. See BR-23. |
| Action event | One immutable log entry of a status or proposed action. |
| Current action | Latest action event of the current stay. See AR-04. |
| Previous stay | Label for events dated before the current `in_stock_since`. |
| Baseline (t0) | Aging count and value captured at the seed load. |
