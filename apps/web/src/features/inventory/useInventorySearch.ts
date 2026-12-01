import { useSearchParams } from 'react-router';
import { FILTERS, readSearch, type Filters } from './search';

export function useInventorySearch() {
  const [params, setParams] = useSearchParams();

  function change(edit: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    edit(next);
    // Each change that alters the address is one step of the browser history.
    if (next.toString() !== params.toString()) setParams(next);
  }

  return {
    ...readSearch(params),
    /** A filter change returns to the first page. */
    setFilters(filters: Partial<Filters>) {
      change((next) => {
        let changed = false;
        for (const name of FILTERS) {
          const value = filters[name];
          if (value === undefined || value === (next.get(name) ?? '')) continue;
          if (value === '') next.delete(name);
          else next.set(name, value);
          changed = true;
        }
        if (changed) next.delete('page');
      });
    },
    setPage(page: number) {
      change((next) => {
        if (page > 1) next.set('page', String(page));
        else next.delete('page');
      });
    },
    reset() {
      change((next) => {
        for (const name of [...FILTERS, 'page']) next.delete(name);
      });
    },
  };
}

export type InventorySearch = ReturnType<typeof useInventorySearch>;
