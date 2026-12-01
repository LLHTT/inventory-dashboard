import type { Config } from '@inventory/contracts';
import { useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { StateView } from '../../shared/design-system/ui';
import { both, region, type Region } from '../../shared/query';
import { FilterBar } from './FilterBar';
import { InventoryTable } from './InventoryTable';
import { KpiBar } from './KpiBar';
import type { InventoryView } from './useInventory';

const FIX = 'Correct the days filter to see';

/** Filters, figures and table of one view: they change together (BR-32). */
export function InventorySection({ view, config }: { view: InventoryView; config: Region<Config> }) {
  const { search, query } = view;
  const data = both(region(query), config);
  const results = useRef<HTMLDivElement>(null);
  const { key } = useLocation();
  // Boxes holding text that cannot be read, as of one address.
  const [unreadable, setUnreadable] = useState({ key, names: [] as string[] });
  const invalid =
    search.query === null || (unreadable.key === key && unreadable.names.length > 0);

  function report(name: string, isUnreadable: boolean) {
    setUnreadable((current) => {
      const others = (current.key === key ? current.names : []).filter((other) => other !== name);
      return { key, names: isUnreadable ? [...others, name] : others };
    });
  }

  // The pagination buttons are replaced while a page loads, so the results keep the focus.
  function showPage(page: number) {
    results.current?.focus();
    search.setPage(page);
  }

  return (
    <>
      <FilterBar search={search} onUnreadable={report} />
      {invalid ? (
        <StateView state="empty" message={`${FIX} the figures.`} />
      ) : data.state === 'loading' ? (
        <StateView state="loading" message="Loading figures…" />
      ) : data.state === 'error' ? (
        <StateView state="error" message="The figures could not be loaded." onRetry={data.retry} />
      ) : (
        <KpiBar kpis={data.data[0].kpis} config={data.data[1]} />
      )}
      <div
        ref={results}
        role="group"
        aria-label="Inventory results"
        tabIndex={-1}
        className="min-w-0"
      >
        {invalid ? (
          <StateView state="empty" message={`${FIX} the vehicles.`} />
        ) : data.state === 'loading' ? (
          <StateView state="loading" message="Loading inventory…" />
        ) : data.state === 'error' ? (
          <StateView
            state="error"
            message="The inventory could not be loaded."
            onRetry={data.retry}
          />
        ) : (
          <InventoryTable
            inventory={data.data[0]}
            config={data.data[1]}
            search={search}
            onPage={showPage}
          />
        )}
      </div>
    </>
  );
}
