export const COLUMNS = [
  'store_code',
  'stock_number',
  'vin',
  'make',
  'model',
  'model_year',
  'inventory_type',
  'source_status',
  'in_stock_since',
  'list_price',
] as const;

export type Row = Record<(typeof COLUMNS)[number], string>;

// A quoted value with doubled quotes inside, or a value without any quote.
const VALUE = /^(?:"((?:[^"]|"")*)"|([^",]*))(,|$)/;

function splitLine(line: string): string[] | null {
  const values: string[] = [];
  let rest = line;
  for (;;) {
    const match = VALUE.exec(rest);
    if (!match) return null;
    const [whole, quoted, plain, separator] = match;
    values.push(quoted === undefined ? (plain ?? '') : quoted.replaceAll('""', '"'));
    if (separator !== ',') return values;
    rest = rest.slice(whole.length);
  }
}

/** Null when the line cannot be read as one row (BR-24). */
export function parseRow(line: string): Row | null {
  const values = splitLine(line);
  if (values?.length !== COLUMNS.length) return null;
  return Object.fromEntries(COLUMNS.map((column, i) => [column, values[i]])) as Row;
}
