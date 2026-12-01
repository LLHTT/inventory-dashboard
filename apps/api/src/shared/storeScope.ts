/**
 * The store a repository is limited to. It is made from the session once, so that no
 * method of a repository takes a store from its caller (ADR-0003).
 */
export interface StoreScope {
  readonly storeId: string;
}
