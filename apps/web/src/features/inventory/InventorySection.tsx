import type { Config } from '@inventory/contracts';
import { useRef, useState } from 'react';
import { StateView } from '../../shared/design-system/ui';
import { KeepFocus } from '../../shared/focus';
import { both, region, type Region } from '../../shared/query';
import { FilterBar } from './FilterBar';
import { InventoryTable, type VehicleLink } from './InventoryTable';
import { KpiBar } from './KpiBar';
import type { InventoryView } from './useInventory';

const FIX = 'Correct the days filter to see';

/** Filters, figures and table of one view: they change together (BR-32). */
export function InventorySection({
  view,
  config,
  vehicleLink,
}: {
  view: InventoryView;
  config: Region<Config>;
  vehicleLink: VehicleLink;
}) {
  const { search, query } = view;
  const data = both(region(query), config);
  const results = useRef<HTMLDivElement>(null);
  // The controls holding text that cannot be read.
  const [unreadable, setUnreadable] = useState<string[]>([]);
  const invalid = search.query === null || unreadable.length > 0;

  function report(name: string, isUnreadable: boolean) {
    setUnreadable((names) => {
      const others = names.filter((other) => other !== name);
      return isUnreadable ? [...others, name] : others;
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
      <KeepFocus>
        {invalid ? (
          <StateView state="empty" message={`${FIX} the figures.`} />
        ) : data.state === 'loading' ? (
          <StateView state="loading" message="Loading figures…" />
        ) : data.state === 'error' ? (
          <StateView state="error" message="The figures could not be loaded." onRetry={data.retry} />
        ) : (
          <KpiBar kpis={data.data[0].kpis} config={data.data[1]} />
        )}
      </KeepFocus>
      <div
        ref={results}
        role="group"
        aria-label="Inventory results"
        tabIndex={-1}
        className="min-w-0"
      >
        <KeepFocus>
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
              vehicleLink={vehicleLink}
            />
          )}
        </KeepFocus>
      </div>
    </>
  );
}
