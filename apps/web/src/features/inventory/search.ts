// The address of the dashboard: filters and page (data-model.md "Dashboard view").
import { inventoryQuerySchema } from '@inventory/contracts';

export const FILTERS = ['make', 'model', 'minDays', 'maxDays'] as const;
export type Filter = (typeof FILTERS)[number];
export type Filters = Record<Filter, string>;

export const WHOLE_NUMBER = 'Enter a whole number of days.';
const RANGE = 'The minimum must not be above the maximum.';

const accepts = (input: Record<string, string>) => inventoryQuerySchema.safeParse(input).success;

export interface Search {
  /** As written in the address; empty means no filter. */
  filters: Filters;
  page: number;
  errors: Partial<Record<Filter, string>>;
  /** The query to send, or null while a filter cannot be sent. */
  query: string | null;
}

export function readSearch(params: URLSearchParams): Search {
  const filters = Object.fromEntries(
    FILTERS.map((name) => [name, params.get(name) ?? '']),
  ) as Filters;
  const written = params.get('page') ?? '';
  const page = written !== '' && accepts({ page: written }) ? Number(written) : 1;

  const errors: Search['errors'] = {};
  const { minDays, maxDays } = filters;
  for (const name of ['minDays', 'maxDays'] as const) {
    if (filters[name] !== '' && !accepts({ [name]: filters[name] })) errors[name] = WHOLE_NUMBER;
  }
  if (!errors.minDays && !errors.maxDays && minDays && maxDays) {
    if (!accepts({ minDays, maxDays })) errors.minDays = RANGE;
  }

  const query = new URLSearchParams();
  for (const name of FILTERS) if (filters[name] !== '') query.set(name, filters[name]);
  if (page > 1) query.set('page', String(page));
  return {
    filters,
    page,
    errors,
    query: Object.keys(errors).length ? null : query.toString(),
  };
}
