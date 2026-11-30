# Contract: Policy configuration

File: `config/app.config.json`. Every key is required; unknown keys are rejected.

| Key | Type and rule | Value |
|---|---|---|
| `aging_threshold_days` | Whole number, 0 or more | `90` |
| `actions[]` | `{code, label, definition, active}`; at least one; codes unique and not blank | The seven rows of [`actions.md`](../../../docs/domain/actions.md), all active |
| `source_status_mapping` | Source value → `in_stock`, `in_transit` or `sold` | BR-01 |
| `source_date_formats` | At least one of `iso-date`, `iso-datetime` | `["iso-date"]` |
| `currency` | Three-letter ISO 4217 code | `"USD"` |
| `display_format` | `{locale}` | `{"locale": "en-US"}` |

An invalid file stops the mock with one message per problem, each naming the key. No default is used.
