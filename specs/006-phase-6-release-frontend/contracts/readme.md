# Contract: root README

Sections, in this order. `FR-nnn` refers to [spec.md](../spec.md).

| Section | Must say | FR |
|---|---|---|
| Title and summary | What the dashboard does; frontend only | 001 |
| Mocked data | Mocked and synthetic; no security or data integrity guarantee | 005 |
| Prerequisites | Git; Node 22.22.2+ in the 22 line; pnpm 12.23.0 and its install command; network access; verified systems | 002 |
| Run | Clone (not counted); `pnpm install`; `pnpm dev`; the printed address, normally `http://localhost:5173`; plain network addresses and blocked service workers do not work | 003 |
| Demo accounts | `manager.a` and `manager.b`, password, store; the password protects nothing | 004 |
| What to expect | Actions kept in this browser; a refresh shows only changes made in the same browser; dates from 27 November 2026, 1:00 PM EST; days in stock fixed; reset with `inventoryMock.reset()` | 006, 007 |
| Checks | Commands, the one-time browser install, which need Docker | 009 |
| Test status | Results against the mock are simulated; AC-10, 11, 12, 33 deferred, untested | 008 |
| Documents | Links to plan, system design, ADRs, domain, design system, mock README | 009 |
