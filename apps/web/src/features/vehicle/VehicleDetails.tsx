import type { Config, VehicleDetail } from '@inventory/contracts';
import { Badge, Table, type TableColumn } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';
import { STATUS_LABEL, TYPE_LABEL, vinValue } from '../../shared/vehicle';

const COLUMNS: TableColumn[] = [
  { key: 'field', header: 'Field', type: 'text' },
  { key: 'value', header: 'Value', type: 'text' },
];

/** What was received about one vehicle. A missing value stays missing. */
export function VehicleDetails({ detail, config }: { detail: VehicleDetail; config: Config }) {
  const format = formatters(config);
  const { vehicle, sourceStatus } = detail;
  const fields = [
    ['Stock number', vehicle.stockNumber],
    ['VIN', vinValue(vehicle)],
    ['Make', vehicle.make],
    ['Model', vehicle.model],
    ['Model year', vehicle.modelYear],
    ['Inventory type', vehicle.inventoryType && TYPE_LABEL[vehicle.inventoryType]],
    ['Status', vehicle.status && STATUS_LABEL[vehicle.status]],
    ['Received status', sourceStatus],
    ['List price', format.money(vehicle.listPrice)],
    ['In stock since', format.date(vehicle.inStockSince)],
    ['Days in stock', format.number(vehicle.daysInStock)],
    ['Aging start date', format.date(vehicle.agingStartDate)],
    // Empty, not missing: a vehicle that is not aging has no mark.
    ['Aging', vehicle.isAging ? <Badge tone="aging">Aging</Badge> : ''],
    ['Current action', vehicle.currentAction?.label],
  ] as const;

  return (
    <Table
      caption="Vehicle details"
      columns={COLUMNS}
      emptyMessage="There are no details to show."
      rows={fields.map(([field, value]) => ({ id: field, cells: { field, value } }))}
    />
  );
}
