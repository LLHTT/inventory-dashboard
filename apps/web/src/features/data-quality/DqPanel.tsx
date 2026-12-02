import type { DataQuality } from '@inventory/contracts';
import { Card, StateView, Table, type TableColumn } from '../../shared/design-system/ui';
import { KeepFocus } from '../../shared/focus';
import { region } from '../../shared/query';
import { problem, reason } from './labels';
import { useDataQuality } from './useDataQuality';

const VEHICLES: TableColumn[] = [
  { key: 'stockNumber', header: 'Stock number', type: 'text' },
  { key: 'vin', header: 'VIN', type: 'text' },
  { key: 'make', header: 'Make', type: 'text' },
  { key: 'model', header: 'Model', type: 'text' },
  { key: 'problems', header: 'Problems', type: 'text' },
];
const ROWS: TableColumn[] = [
  { key: 'reason', header: 'Reason', type: 'text' },
  { key: 'rawRow', header: 'Received row', type: 'text' },
];

type Entry = DataQuality['vehicles'][number];

/** A vehicle with neither identifier is named by the row it came from (BR-25). */
const identified = ({ stockNumber, vin, rawRow }: Entry) =>
  stockNumber ?? (vin === null ? `Received row: ${rawRow}` : null);

/** BR-25: every exception of the store. The inventory filters do not apply. */
export function DqPanel() {
  const data = region(useDataQuality());

  return (
    <Card title="Data quality">
      <KeepFocus>
        {data.state === 'loading' ? (
          <StateView state="loading" message="Loading data quality…" />
        ) : data.state === 'error' ? (
          <StateView
            state="error"
            message="The data quality list could not be loaded."
            onRetry={data.retry}
          />
        ) : (
          // A card breaks long words; table cells keep theirs and the table scrolls.
          <div className="flex min-w-0 flex-col gap-4 wrap-normal">
            <Table
              caption="Vehicles with data-quality problems"
              columns={VEHICLES}
              emptyMessage="No vehicle has a data-quality problem."
              rows={data.data.vehicles.map((vehicle) => ({
                id: vehicle.id,
                cells: {
                  stockNumber: identified(vehicle),
                  vin: vehicle.vin,
                  make: vehicle.make,
                  model: vehicle.model,
                  problems: (
                    <ul>
                      {vehicle.dqCodes.map((code) => (
                        <li key={code}>{problem(code)}</li>
                      ))}
                    </ul>
                  ),
                },
              }))}
            />
            <Table
              caption="Rows not imported"
              columns={ROWS}
              emptyMessage="Every received row was imported."
              rows={data.data.importExceptions.map((entry) => ({
                id: entry.id,
                cells: {
                  reason: reason(entry.reason),
                  rawRow: entry.rawRow ?? 'Not shown: the row belongs to another store.',
                },
              }))}
            />
          </div>
        )}
      </KeepFocus>
    </Card>
  );
}
