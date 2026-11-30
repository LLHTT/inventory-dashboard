import type { Policy } from '../src/shared';

export const policy: Policy = {
  aging_threshold_days: 90,
  actions: [
    { code: 'UNDER_REVIEW', label: 'Under Review', definition: 'Seen.', active: true },
    { code: 'NO_ACTION', label: 'No Action', definition: 'None.', active: true },
    { code: 'OLD_CODE', label: 'Old Code', definition: 'Retired.', active: false },
  ],
  source_status_mapping: {
    available: 'in_stock',
    'in reconditioning': 'in_stock',
    'on hold': 'in_stock',
    'in transit': 'in_transit',
    'sold pending delivery': 'sold',
    sold: 'sold',
    wholesaled: 'sold',
  },
  source_date_formats: ['iso-date'],
  currency: 'USD',
  display_format: { locale: 'en-US' },
};

/** 13:00 in New York on 2026-11-27. */
export const NOW = new Date('2026-11-27T18:00:00Z');
export const TODAY = '2026-11-27';
export const ZONE = 'America/New_York';
