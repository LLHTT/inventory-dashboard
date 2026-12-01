# Contracts: Phase 11

Routes `vehicle` and `logAction` of the [route registry](../../../packages/contracts/src/routes.ts).

| Item | Value |
|---|---|
| Header | `Idempotency-Key`, optional |
| New code | `IDEMPOTENCY_CONFLICT`, 409 |
| Security event | `authz.cross_store_denied` with `targetStoreId`, `resource`, `resourceId` |
