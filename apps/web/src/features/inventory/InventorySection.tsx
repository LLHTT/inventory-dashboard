import type { Config } from '@inventory/contracts';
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

  return (
    <>
      <FilterBar search={search} />
      {search.query === null ? (
        <>
          <StateView state="empty" message={`${FIX} the figures.`} />
          <StateView state="empty" message={`${FIX} the vehicles.`} />
        </>
      ) : data.state === 'loading' ? (
        <>
          <StateView state="loading" message="Loading figures…" />
          <StateView state="loading" message="Loading inventory…" />
        </>
      ) : data.state === 'error' ? (
        <>
          <StateView state="error" message="The figures could not be loaded." onRetry={data.retry} />
          <StateView
            state="error"
            message="The inventory could not be loaded."
            onRetry={data.retry}
          />
        </>
      ) : (
        <>
          <KpiBar kpis={data.data[0].kpis} config={data.data[1]} />
          <InventoryTable inventory={data.data[0]} config={data.data[1]} search={search} />
        </>
      )}
    </>
  );
}
