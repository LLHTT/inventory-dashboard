import type { Vehicle } from '@inventory/contracts';
import { Badge } from '../design-system/ui';
import { VIN_MARK } from './labels';

/** The VIN as received, with its problem in words. `null` when there is neither. */
export function vinValue({ vin, vinFlag }: Pick<Vehicle, 'vin' | 'vinFlag'>) {
  const mark = VIN_MARK[vinFlag];
  if (mark === null) return vin;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {vin !== null && <span>{vin}</span>}
      <Badge tone="warning">{mark}</Badge>
    </div>
  );
}
