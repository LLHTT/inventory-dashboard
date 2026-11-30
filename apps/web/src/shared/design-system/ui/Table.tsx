import { cva } from 'class-variance-authority';
import { useId, type ReactNode } from 'react';
import { NoValue } from './internal/NoValue';
import { StateView } from './StateView';

// The column type alone decides the alignment of the header and the cells (DS-08).
const alignment = cva('px-4 py-2 align-top', {
  variants: {
    type: {
      text: 'text-left',
      number: 'text-right tabular-nums',
      money: 'text-right tabular-nums',
    },
  },
});

export interface TableColumn {
  key: string;
  header: string;
  type: 'text' | 'number' | 'money';
}

export interface TableRow {
  id: string;
  /** Ready to display, by column key. A missing or `null` cell has no value. */
  cells: Readonly<Record<string, ReactNode>>;
}

export interface TableProps {
  caption: string;
  columns: readonly TableColumn[];
  /** Shown in this order. */
  rows: readonly TableRow[];
  emptyMessage: string;
}

export function Table({ caption, columns, rows, emptyMessage }: TableProps) {
  const captionId = useId();

  if (rows.length === 0) return <StateView state="empty" message={emptyMessage} />;

  return (
    // A wide table scrolls inside this region, which the keyboard can reach.
    <div
      role="region"
      aria-labelledby={captionId}
      tabIndex={0}
      className="relative overflow-x-auto rounded-card border border-border bg-surface"
    >
      <table className="w-full border-collapse text-sm text-foreground">
        <caption id={captionId} className="px-4 py-3 text-left text-base font-semibold">
          {caption}
        </caption>
        <thead>
          <tr className="border-b border-border">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={alignment({
                  type: column.type,
                  className: 'font-semibold whitespace-nowrap',
                })}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-b border-border">
              {columns.map((column) => (
                <td key={column.key} className={alignment({ type: column.type })}>
                  {row.cells[column.key] ?? <NoValue />}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
