import { useState } from 'react';
import { Button, Select, StateView } from '../../shared/design-system/ui';
import { KeepFocus } from '../../shared/focus';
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

export function FilterBar({
  search,
  onUnreadable,
}: {
  search: InventorySearch;
  onUnreadable: (name: 'minDays' | 'maxDays', unreadable: boolean) => void;
}) {
  // Counts resets, so that each one also empties a box holding unreadable text.
  const [resets, setResets] = useState(0);
  const facets = region(useFacets());
  const { filters, errors, setFilters, reset } = search;

  return (
    <KeepFocus>
      {facets.state === 'loading' ? (
        <StateView state="loading" message="Loading filters…" />
      ) : facets.state === 'error' ? (
        <StateView
          state="error"
          message="The filters could not be loaded."
          onRetry={facets.retry}
        />
      ) : (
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
            key={`minDays-${resets}`}
            onUnreadable={(unreadable) => onUnreadable('minDays', unreadable)}
            label="Minimum days"
            name="minDays"
            value={filters.minDays}
            error={errors.minDays}
            onApply={(minDays) => setFilters({ minDays })}
          />
          <DaysInput
            key={`maxDays-${resets}`}
            onUnreadable={(unreadable) => onUnreadable('maxDays', unreadable)}
            label="Maximum days"
            name="maxDays"
            value={filters.maxDays}
            error={errors.maxDays}
            onApply={(maxDays) => setFilters({ maxDays })}
          />
          <div className="lg:self-end">
            <Button
              variant="secondary"
              onClick={() => {
                setResets(resets + 1);
                reset();
              }}
            >
              Reset filters
            </Button>
          </div>
        </div>
      )}
    </KeepFocus>
  );
}
