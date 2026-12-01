import { Button, Select, StateView } from '../../shared/design-system/ui';
import { region } from '../../shared/query';
import { DaysInput } from './DaysInput';
import { useFacets } from './useFacets';
import type { InventorySearch } from './useInventorySearch';

/** The store's values, with the chosen one kept even if no listed vehicle has it. */
const options = (values: string[], chosen: string) =>
  (chosen === '' || values.includes(chosen) ? values : [chosen, ...values]).map((value) => ({
    value,
    label: value,
  }));

export function FilterBar({ search }: { search: InventorySearch }) {
  const facets = region(useFacets());
  const { filters, errors, setFilters, reset } = search;

  if (facets.state === 'loading') return <StateView state="loading" message="Loading filters…" />;
  if (facets.state === 'error') {
    return (
      <StateView state="error" message="The filters could not be loaded." onRetry={facets.retry} />
    );
  }
  return (
    <div className="grid items-start gap-4 md:grid-cols-2 lg:grid-cols-5">
      <Select
        label="Make"
        name="make"
        placeholder="All makes"
        options={options(facets.data.makes, filters.make)}
        value={filters.make}
        onChange={(make) => setFilters({ make })}
      />
      <Select
        label="Model"
        name="model"
        placeholder="All models"
        options={options(facets.data.models, filters.model)}
        value={filters.model}
        onChange={(model) => setFilters({ model })}
      />
      <DaysInput
        label="Minimum days"
        name="minDays"
        value={filters.minDays}
        error={errors.minDays}
        onApply={(minDays) => setFilters({ minDays })}
      />
      <DaysInput
        label="Maximum days"
        name="maxDays"
        value={filters.maxDays}
        error={errors.maxDays}
        onApply={(maxDays) => setFilters({ maxDays })}
      />
      <div className="lg:self-end">
        <Button variant="secondary" onClick={reset}>
          Reset filters
        </Button>
      </div>
    </div>
  );
}
