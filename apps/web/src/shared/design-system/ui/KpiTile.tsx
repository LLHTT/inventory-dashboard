import { useId } from 'react';
import { NoValue } from './internal/NoValue';

export interface KpiTileProps {
  label: string;
  /** Ready to display. `null` means there is no value. */
  value: string | null;
  note?: string;
}

export function KpiTile({ label, value, note }: KpiTileProps) {
  const labelId = useId();

  return (
    // A figure never breaks across lines, where it could be misread. A figure too wide for
    // the tile scrolls inside it, and the keyboard can reach it.
    <div
      role="group"
      aria-labelledby={labelId}
      tabIndex={0}
      className="relative flex min-w-0 flex-col gap-1 overflow-x-auto rounded-card border border-border bg-surface p-4 text-foreground shadow-card"
    >
      <p id={labelId} className="text-sm font-medium text-muted-foreground">
        {label}
      </p>
      <p className="font-heading text-3xl font-bold whitespace-nowrap tabular-nums">
        {value ?? <NoValue />}
      </p>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}
