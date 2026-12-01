import { useState, type ReactNode } from 'react';
import {
  Badge,
  Button,
  Card,
  Input,
  KpiTile,
  Select,
  StateView,
  Table,
  TextLink,
  type InputProps,
  type SelectProps,
  type TableColumn,
  type TableRow,
} from '../../shared/design-system/ui';

// Synthetic example content. None of it describes a real vehicle or a policy.
const LONG =
  'An unusually long example value that has to wrap inside its component: Examplemodelnamewithoutanybreaks';
const OPTIONS = [
  { value: 'a', label: 'Example A' },
  { value: 'b', label: 'Example B' },
];
const COLUMNS: TableColumn[] = [
  { key: 'model', header: 'Model', type: 'text' },
  { key: 'age', header: 'Age', type: 'text' },
  { key: 'days', header: 'Days', type: 'number' },
  { key: 'price', header: 'Price', type: 'money' },
];
const ROWS: TableRow[] = [
  {
    id: '1',
    cells: {
      model: 'Example A',
      age: <Badge tone="aging">Aging</Badge>,
      days: '120',
      price: '12,345.00',
    },
  },
  { id: '2', cells: { model: LONG, days: '8', price: '1,234,567,890.00' } },
  { id: '3', cells: { model: 'Example B', days: null, price: null } },
];
const WIDE_COLUMNS: TableColumn[] = Array.from({ length: 12 }, (_, index) => ({
  key: `c${index}`,
  header: `Example column ${index + 1}`,
  type: 'text',
}));
const WIDE_ROWS: TableRow[] = [
  {
    id: '1',
    cells: Object.fromEntries(WIDE_COLUMNS.map((column) => [column.key, 'Example'])),
  },
];

function Example({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section data-component={name} className="flex min-w-0 flex-col gap-3">
      <h3 className="text-lg font-semibold">{name}</h3>
      {children}
    </section>
  );
}

const row = 'flex flex-wrap items-center gap-3';
const grid = 'grid grid-cols-1 items-start gap-3 md:grid-cols-2 lg:grid-cols-3';

function ExampleInput(props: Omit<InputProps, 'name' | 'value' | 'onChange'>) {
  const [value, setValue] = useState('');
  return <Input {...props} name={props.label} value={value} onChange={setValue} />;
}

function ExampleSelect(props: Omit<SelectProps, 'name' | 'value' | 'onChange' | 'options'>) {
  const [value, setValue] = useState('');
  return <Select {...props} name={props.label} options={OPTIONS} value={value} onChange={setValue} />;
}

function ExampleRetry() {
  const [retries, setRetries] = useState(0);
  return (
    <StateView
      state="error"
      message={`The example could not be loaded. Retries: ${retries}`}
      onRetry={() => setRetries(retries + 1)}
    />
  );
}

export function ComponentExamples() {
  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-2xl font-semibold">Components</h2>
      <Example name="PageLayout">
        <p>This page is a PageLayout with Badges and Buttons in its header.</p>
      </Example>
      <Example name="Button">
        <div className={row}>
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button type="submit">Submit</Button>
          <Button disabled>Primary disabled</Button>
          <Button variant="secondary" disabled>
            Secondary disabled
          </Button>
        </div>
      </Example>
      <Example name="Badge">
        <div className={row}>
          <Badge>Neutral</Badge>
          <Badge tone="warning">Warning</Badge>
          <Badge tone="aging">Aging</Badge>
        </div>
      </Example>
      <Example name="Card">
        <div className={grid}>
          <Card title="Card with a title">
            <p>{LONG}</p>
          </Card>
          <Card>
            <p>Card without a title.</p>
          </Card>
        </div>
      </Example>
      <Example name="Input">
        <div className={grid}>
          <ExampleInput label="Text" />
          <ExampleInput label="Number" type="number" />
          <ExampleInput label="Password" type="password" autoComplete="off" />
          <ExampleInput label="Note" multiline />
          <ExampleInput label="Invalid text" error="Enter an example value." />
          <ExampleInput label="Disabled text" disabled />
        </div>
      </Example>
      <Example name="Select">
        <div className={grid}>
          <ExampleSelect label="Example choice" placeholder="All examples" />
          <ExampleSelect
            label="Invalid choice"
            placeholder="Choose one"
            error="Choose an example."
          />
          <ExampleSelect label="Disabled choice" disabled />
        </div>
      </Example>
      <Example name="KpiTile">
        <div className={grid}>
          <KpiTile label="Example figure" value="42" />
          <KpiTile label="Figure with a note" value="12,345.00" note="1 example without a value" />
          <KpiTile label="Figure without a value" value={null} />
          <KpiTile label="Very large figure" value="1,234,567,890,123,456,789.00" />
        </div>
      </Example>
      <Example name="StateView">
        <div className={grid}>
          <StateView state="loading" message="Loading the example…" />
          <StateView state="empty" message="No examples match." />
          <StateView state="error" message="The example is not available." />
          <ExampleRetry />
        </div>
      </Example>
      <Example name="TextLink">
        <div className={row}>
          <TextLink to="/design-system">Example link</TextLink>
        </div>
      </Example>
      <Example name="Table">
        <Table caption="Example rows" columns={COLUMNS} rows={ROWS} emptyMessage="No rows." />
        <Table
          caption="Wide example"
          columns={WIDE_COLUMNS}
          rows={WIDE_ROWS}
          emptyMessage="No rows."
        />
        <Table
          caption="Empty example"
          columns={COLUMNS}
          rows={[]}
          emptyMessage="This example table has no rows."
        />
      </Example>
    </section>
  );
}
