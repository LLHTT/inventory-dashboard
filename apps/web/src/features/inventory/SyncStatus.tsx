import type { Config } from '@inventory/contracts';
import { useState } from 'react';
import { Badge } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';
import { region, type Region } from '../../shared/query';
import type { InventoryView } from './useInventory';

interface Sync {
  lastSyncedAt: string;
  synthetic: boolean;
}

/** BR-17 and BR-20: when the data was synced and that it is synthetic. */
export function SyncStatus({
  view,
  config,
  timeZone,
}: {
  view: InventoryView;
  config: Region<Config>;
  timeZone: string;
}) {
  const current = region(view.query);
  // The sync belongs to the store, not to the filters, so it stays while another view loads.
  const [last, setLast] = useState<Sync>();
  if (current.state === 'ready') {
    const { lastSyncedAt, synthetic } = current.data;
    if (last?.lastSyncedAt !== lastSyncedAt || last.synthetic !== synthetic) {
      setLast({ lastSyncedAt, synthetic });
    }
  } else if (current.state === 'error' && last) {
    setLast(undefined);
  }

  if (!last || current.state === 'error' || config.state !== 'ready') return null;
  const format = formatters(config.data);
  return (
    <>
      <p className="text-sm">Last synced at {format.dateTime(last.lastSyncedAt, timeZone)}</p>
      {last.synthetic && <Badge>Synthetic data</Badge>}
    </>
  );
}
