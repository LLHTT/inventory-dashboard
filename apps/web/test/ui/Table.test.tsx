import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Table, type TableColumn } from '../../src/shared/design-system/ui';

const columns: TableColumn[] = [
  { key: 'model', header: 'Model', type: 'text' },
  { key: 'days', header: 'Days', type: 'number' },
  { key: 'price', header: 'Price', type: 'money' },
];
const rows = [
  { id: '2', cells: { model: 'Example B', days: '120', price: null } },
  { id: '1', cells: { model: 'Example A', days: '3' } },
];
const table = (data = rows) => (
  <Table caption="Vehicles" columns={columns} rows={data} emptyMessage="No vehicles." />
);
const header = (name: string) => screen.getByRole('columnheader', { name });
const cell = (name: string) => screen.getByRole('cell', { name });

describe('Table', () => {
  it('names the table and its scroll region, which the keyboard can reach', () => {
    render(table());

    expect(screen.getByRole('table', { name: 'Vehicles' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Vehicles' })).toHaveAttribute('tabindex', '0');
  });

  it('aligns text columns left, header included', () => {
    render(table());

    expect(header('Model')).toHaveClass('text-left');
    expect(cell('Example A')).toHaveClass('text-left');
  });

  it.each([
    ['Days', '120'],
    ['Price', null],
  ])('aligns the %s column right with tabular numerals, header included', (name, value) => {
    render(table());
    const first = value ? cell(value) : screen.getAllByRole('cell')[2];

    expect(header(name)).toHaveClass('text-right', 'tabular-nums');
    expect(first).toHaveClass('text-right', 'tabular-nums');
  });

  it('keeps the row order it receives and offers no sorting', () => {
    render(table());

    const models = screen.getAllByRole('row').slice(1);
    expect(models.map((row) => row.firstChild?.textContent)).toEqual(['Example B', 'Example A']);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(header('Days')).not.toHaveAttribute('aria-sort');
  });

  it('shows "No value" for a null or missing cell, never zero', () => {
    render(table());

    const empty = screen.getAllByRole('cell').filter((item) => item.textContent === '—No value');
    expect(empty).toHaveLength(2);
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('shows the empty view without rows', () => {
    render(table([]));

    expect(screen.getByText('No vehicles.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
