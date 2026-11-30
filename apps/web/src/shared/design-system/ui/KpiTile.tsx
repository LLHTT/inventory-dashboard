import { Fragment, useId } from 'react';
import { NoValue } from './internal/NoValue';

// Between two digit groups: after a separator that three digits follow.
const GROUP_BREAK = /(?<=[.,'\s])(?=\d{3})/;

/** The text unchanged, wrapping between digit groups so that no figure is cut or misread. */
function figure(value: string) {
  return value.split(GROUP_BREAK).map((part, index) => (
    <Fragment key={index}>
      {index > 0 && <wbr />}
      {part}
    </Fragment>
  ));
}

export interface KpiTileProps {
  label: string;
  /** Ready to display. `null` means there is no value. */
  value: string | null;
  note?: string;
}

export function KpiTile({ label, value, note }: KpiTileProps) {
  const labelId = useId();

  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-col gap-1 rounded-card border border-border bg-surface p-4 text-foreground shadow-card"
    >
      <p id={labelId} className="text-sm font-medium text-muted-foreground">
        {label}
      </p>
      <p className="font-heading text-3xl font-bold wrap-break-word tabular-nums">
        {value === null ? <NoValue /> : figure(value)}
      </p>
      {note && <p className="text-sm text-muted-foreground">{note}</p>}
    </div>
  );
}
