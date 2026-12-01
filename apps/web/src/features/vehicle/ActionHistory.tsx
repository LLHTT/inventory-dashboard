import type { Config, VehicleDetail } from '@inventory/contracts';
import { Badge, Card, StateView, Table, type TableColumn } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';

const COLUMNS: TableColumn[] = [
  { key: 'time', header: 'Date and time', type: 'text' },
  { key: 'action', header: 'Action', type: 'text' },
  { key: 'note', header: 'Note', type: 'text' },
  { key: 'user', header: 'User', type: 'text' },
];

/** AR-05: every event as received. Nothing here changes or removes one. */
export function ActionHistory({
  detail,
  config,
  timeZone,
}: {
  detail: VehicleDetail;
  config: Config;
  timeZone: string;
}) {
  const format = formatters(config);

  return (
    <Card title="History">
      {detail.vehicle.status === 'sold' ? (
        // Showing the history of a sold vehicle is later work (BR-L14).
        <StateView state="empty" message="History of sold vehicles is not shown." />
      ) : (
        // A card breaks long words; table cells keep theirs and the table scrolls.
        <div className="min-w-0 wrap-normal">
          <Table
            caption="Action history"
            columns={COLUMNS}
            emptyMessage="No actions have been logged for this vehicle."
            rows={detail.history.map((event) => ({
              id: event.id,
              cells: {
                time: format.dateTime(event.createdAt, timeZone),
                action: (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{event.label}</span>
                    {event.previousStay && <Badge>Previous stay</Badge>}
                  </div>
                ),
                note: event.note && (
                  <div className="max-w-form whitespace-pre-wrap wrap-anywhere">{event.note}</div>
                ),
                user: event.userName,
              },
            }))}
          />
        </div>
      )}
    </Card>
  );
}
