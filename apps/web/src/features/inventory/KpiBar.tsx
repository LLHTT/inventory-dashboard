import type { Config, Kpis } from '@inventory/contracts';
import { KpiTile } from '../../shared/design-system/ui';
import { formatters } from '../../shared/format';

export function KpiBar({ kpis, config }: { kpis: Kpis; config: Config }) {
  const format = formatters(config);
  const unpriced = kpis.agingWithoutPriceCount;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <KpiTile label="Aging vehicles" value={format.number(kpis.agingCount)} />
      <KpiTile
        label="Aging value"
        value={format.money(kpis.agingValue)}
        note={`${format.number(unpriced)} aging ${unpriced === 1 ? 'vehicle' : 'vehicles'} without a price`}
      />
      <KpiTile label="Average days in stock" value={format.number(kpis.averageDaysInStock)} />
      <KpiTile
        label="% of lot aging"
        value={format.percent(kpis.agingPercent)}
        note={`${format.number(kpis.noDateCount)} without a valid entry date`}
      />
    </div>
  );
}
