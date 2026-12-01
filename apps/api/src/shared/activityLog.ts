// MR-01. Use cases record what a manager did; a later event bus would start here (ADR-0006).
export interface Activity {
  type: 'login' | 'dashboard_view';
  userId: string;
  storeId: string;
}

export interface ActivityLog {
  record(activity: Activity): Promise<void>;
}
