/** Who a request acts for. Taken from the session only (ADR-0003). */
export interface RequestContext {
  userId: string;
  storeId: string;
  storeTimeZone: string;
}
