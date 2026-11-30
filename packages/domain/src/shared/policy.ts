export type VehicleStatus = 'in_stock' | 'in_transit' | 'sold';

export type DateFormat = 'iso-date' | 'iso-datetime';

export interface ActionDefinition {
  readonly code: string;
  readonly label: string;
  readonly definition: string;
  readonly active: boolean;
}

/** Configured policy (constitution VI). The shape of config/app.config.json. */
export interface Policy {
  readonly aging_threshold_days: number;
  readonly actions: readonly ActionDefinition[];
  readonly source_status_mapping: Readonly<Record<string, VehicleStatus>>;
  readonly source_date_formats: readonly DateFormat[];
  readonly currency: string;
  readonly display_format: { readonly locale: string };
}
