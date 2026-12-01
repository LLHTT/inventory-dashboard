import type { Config, InventoryPage, Vehicle } from '@inventory/contracts';
import { Badge, Button, Table, type TableColumn } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';
import type { InventorySearch } from './useInventorySearch';

const COLUMNS: TableColumn[] = [
  { key: 'stockNumber', header: 'Stock number', type: 'text' },
  { key: 'vin', header: 'VIN', type: 'text' },
  { key: 'make', header: 'Make', type: 'text' },
  { key: 'model', header: 'Model', type: 'text' },
  { key: 'status', header: 'Status', type: 'text' },
  { key: 'days', header: 'Days in stock', type: 'number' },
  { key: 'price', header: 'List price', type: 'money' },
  { key: 'aging', header: 'Aging', type: 'text' },
  { key: 'action', header: 'Current action', type: 'text' },
];

const STATUS = { in_stock: 'In stock', in_transit: 'In transit', sold: 'Sold' } as const;
const VIN_MARK = {
  valid: null,
  missing: 'Missing VIN',
  invalid: 'Invalid VIN',
  duplicate: 'Duplicate VIN',
} as const;

function vinCell({ vin, vinFlag }: Vehicle) {
  const mark = VIN_MARK[vinFlag];
  if (mark === null) return vin;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {vin !== null && <span>{vin}</span>}
      <Badge tone="warning">{mark}</Badge>
    </div>
  );
}

function emptyMessage(search: InventorySearch, total: number) {
  if (total > 0) return 'This page has no vehicles.';
  return Object.values(search.filters).some(Boolean)
    ? 'No vehicles match these filters.'
    : 'There are no vehicles to show.';
}

export function InventoryTable({
  inventory,
  config,
  search,
  onPage,
}: {
  inventory: InventoryPage;
  config: Config;
  search: InventorySearch;
  onPage: (page: number) => void;
}) {
  const format = formatters(config);
  const { items, page, pageSize, total } = inventory;
  const pages = Math.ceil(total / pageSize);

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <Table
        caption="Inventory"
        columns={COLUMNS}
        emptyMessage={emptyMessage(search, total)}
        // The order is the one received (BR-29).
        rows={items.map((vehicle) => ({
          id: vehicle.id,
          cells: {
            stockNumber: vehicle.stockNumber,
            vin: vinCell(vehicle),
            make: vehicle.make,
            model: vehicle.model,
            status: vehicle.status && STATUS[vehicle.status],
            days: format.number(vehicle.daysInStock),
            price: format.money(vehicle.listPrice),
            // Empty, not missing: a vehicle that is not aging has no mark.
            aging: vehicle.isAging ? <Badge tone="aging">Aging</Badge> : '',
            action: vehicle.currentAction?.label,
          },
        }))}
      />
      {total > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {page > pages ? (
            <Button variant="secondary" onClick={() => onPage(1)}>
              First page
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => onPage(page - 1)}
              >
                Previous page
              </Button>
              <p className="text-sm">
                Page {format.number(page)} of {format.number(pages)} · {format.number(total)}{' '}
                {total === 1 ? 'vehicle' : 'vehicles'}
              </p>
              <Button
                variant="secondary"
                disabled={page >= pages}
                onClick={() => onPage(page + 1)}
              >
                Next page
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
