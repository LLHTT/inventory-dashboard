// A deliberate violation for each check C-01 to C-18 and from C-24 (specs: Check Inventory).
// Comments that disable checks are built from parts so the scan does not flag this file.

const lines = (...text) => `${text.join('\n')}\n`;
const add = (file, ...text) => ({ file, content: lines(...text) });
const append = (file, ...text) => ({ file, edit: (source) => source + lines(...text) });
const API = 'apps/api/src';
/** A backend file that imports the given paths. */
const importer = (file, ...paths) =>
  add(`${API}/${file}.ts`, ...paths.map((path) => `export * from '${path}';`));
/** A backend file for another violation file to import. */
const target = (file) => add(`${API}/${file}.ts`, 'export {};');
/** ESLint reports "line:column  error  message  rule". */
const at = (line, text) => new RegExp(`^\\s*${line}:\\d+\\s+(?:error|warning)\\s+.*${text}`, 'm');

const APP = 'apps/web/src/app/__violation__';
const FEATURE = 'apps/web/src/features/__violation__/index';
const DS = 'apps/web/src/shared/design-system';
const INTERNAL = `${DS}/ui/internal/__violation__.ts`;

const replace = (file, from, to) => ({ file, edit: (source) => source.replace(from, to) });
const addToken = (after, token) => replace(`${DS}/tokens.css`, after, `${after}\n  ${token}`);
/** TypeScript reports "file:line:column - error", or "file(line,column): error" without colour. */
const typeError = (line) =>
  new RegExp(`__violation__\\.tsx[(:]${line}[,:]\\d+(?:\\):| -) error TS2322`);

const CONTRACT_ROUTES = 'packages/contracts/src/routes.ts';
const HANDLERS = 'packages/mock-api/src/handlers.ts';
const addRoute = (id, method, path, session) =>
  replace(
    CONTRACT_ROUTES,
    'export const routes = {',
    `export const routes = {
  ${id}: { method: '${method}', path: '${path}', session: ${session}, csrf: false, status: 200, response: null, errors: [] },`,
  );
const addResolver = (id) =>
  replace(
    HANDLERS,
    'export const resolvers: ResolverTable = {',
    `export const resolvers: ResolverTable = {
  ...{ ${id}: () => new HttpResponse() },`,
  );
const DOMAIN = 'packages/domain/src/inventory/__violation__.ts';
const WEB = 'apps/web/src';
/** An image without a name, as the first thing inside a screen. */
const unnamedImage = (file, before) =>
  replace(`${WEB}/app/${file}`, before, `<img src="data:," />${before}`);

const FAILING_TESTS = [
  'scripts/tests/__violation__.test.js',
  'packages/mock-api/test/__violation__.test.ts',
  'apps/web/test/__violation__.test.tsx',
  'apps/api/test/unit/__violation__.test.ts',
];

export default [
  {
    check: 'C-01',
    name: 'type error',
    command: 'pnpm typecheck',
    changes: [add(`${APP}.ts`, "export const count: number = 'many';")],
    expect: ['src/app/__violation__.ts', 'TS2322'],
  },
  {
    check: 'C-01',
    name: 'a type error in the backend',
    command: 'pnpm typecheck',
    changes: [add(`${API}/__violation__.ts`, "export const count: number = 'many';")],
    expect: [/apps\/api typecheck: src\/__violation__\.ts.*TS2322/],
  },
  {
    check: 'C-02',
    name: 'lint error',
    command: 'pnpm lint',
    changes: [add('packages/contracts/src/__violation__.ts', 'const unused = 1;')],
    expect: ['packages/contracts/src/__violation__.ts', at(1, 'no-unused-vars')],
  },
  {
    check: 'C-03',
    name: 'DS-01 raw colour, size and font values',
    command: 'pnpm lint',
    changes: [
      add(`${APP}.ts`, "export const colour = '#11181c';", "export const width = '13px';"),
      add(`${APP}.css`, 'p {', '  font-family: Arial;', '  color: red;', '}'),
    ],
    expect: [
      `DS-01: ${APP}.ts:1`,
      `DS-01: ${APP}.ts:2`,
      `DS-01: ${APP}.css:2`,
      `DS-01: ${APP}.css:3`,
    ],
  },
  {
    check: 'C-04',
    name: 'DS-02 arbitrary value, property, variable and variant',
    command: 'pnpm lint',
    changes: [
      add(
        `${APP}.tsx`,
        'export const Value = () => <p className="w-[13px]" />;',
        'export const Property = () => <p className="[mask-type:luminance]" />;',
        'export const Variable = () => <p className="text-(--brand)" />;',
        'export const Variant = () => <p className="data-[state=open]:flex" />;',
      ),
    ],
    expect: [`${APP}.tsx`, ...[1, 2, 3, 4].map((line) => at(line, 'DS-02'))],
  },
  {
    check: 'C-05',
    name: 'DS-04 style prop',
    command: 'pnpm lint',
    changes: [add(`${APP}.tsx`, 'export const Styled = () => <p style={{ margin: 0 }} />;')],
    expect: [`${APP}.tsx`, at(1, 'DS-04')],
  },
  {
    check: 'C-06',
    name: 'DS-05 primitive colour in a screen',
    command: 'pnpm lint',
    changes: [
      add(
        `${FEATURE}.tsx`,
        'export const Slate = () => <p className="bg-slate-600" />;',
        'export const White = () => <p className="hover:text-white/50" />;',
      ),
    ],
    expect: [`${FEATURE}.tsx`, at(1, 'DS-05'), at(2, 'DS-05')],
  },
  {
    check: 'C-07',
    name: 'DS-06 raw controls in a feature',
    command: 'pnpm lint',
    changes: [
      add(
        `${FEATURE}.tsx`,
        'export const A = () => <button />;',
        'export const B = () => <input />;',
        'export const C = () => <select />;',
        'export const D = () => <table />;',
      ),
    ],
    expect: [`${FEATURE}.tsx`, ...[1, 2, 3, 4].map((line) => at(line, 'DS-06'))],
  },
  {
    check: 'C-08',
    name: 'comments that disable a lint rule or the type check',
    command: 'pnpm lint',
    changes: [
      add(
        `${APP}.ts`,
        `// ${'eslint'}-disable-next-line`,
        'const unused = 1;',
        `// ${'@ts'}-ignore`,
        "export const count: number = 'many';",
      ),
    ],
    expect: [
      'noInlineConfig',
      at(2, 'no-unused-vars'),
      `disabled-check: ${APP}.ts:1`,
      `disabled-check: ${APP}.ts:3`,
    ],
  },
  {
    check: 'C-09',
    name: 'skipped, conditional and focused tests',
    command: 'pnpm lint',
    changes: [
      add(
        'scripts/tests/__violation__.test.js',
        "import { it } from 'vitest';",
        "it.skip('skipped', () => {});",
        "it.only('focused', () => {});",
        "it.skipIf(true)('conditional', () => {});",
        "it('skips itself', ({ skip }) => skip());",
        "it('skipped by option', { skip: true }, () => {});",
      ),
      add(
        'apps/web/e2e/__violation__.spec.ts',
        "import { test } from '@playwright/test';",
        // Padding keeps these line numbers distinct from the file above.
        ...Array(6).fill(''),
        "test.skip('skipped', () => {});",
        "test.only('focused', () => {});",
        "test.fixme('broken', () => {});",
      ),
    ],
    expect: [
      'scripts/tests/__violation__.test.js',
      'apps/web/e2e/__violation__.spec.ts',
      at(2, 'vitest/no-disabled-tests'),
      at(3, 'vitest/no-focused-tests'),
      at(4, 'No skipped'),
      at(5, 'No skipped'),
      at(6, 'No skipped'),
      at(8, 'playwright/no-skipped-test'),
      at(9, 'playwright/no-focused-test'),
      at(10, 'No skipped'),
    ],
  },
  {
    check: 'C-10',
    name: 'a feature imports another feature',
    command: 'pnpm arch',
    changes: [add(`${FEATURE}.ts`, "export * from '../auth';")],
    expect: [`C-10-no-cross-feature: ${FEATURE}.ts`],
  },
  {
    check: 'C-11',
    name: 'a deep import into a feature',
    command: 'pnpm arch',
    changes: [add(`${APP}.ts`, "export * from '../features/auth/useMe';")],
    expect: [`C-11-feature-entry-only: ${APP}.ts`],
  },
  {
    check: 'C-12',
    name: 'web imports the domain rules',
    command: 'pnpm arch',
    changes: [add(`${APP}.ts`, "export type * from '@inventory/domain';")],
    expect: [`C-12-web-no-domain: ${APP}.ts`],
  },
  {
    check: 'C-13',
    name: 'imports of the mock outside its two files and entries',
    command: 'pnpm arch',
    changes: [
      add(`${APP}.ts`, "export * from '@inventory/mock-api/node';"),
      append('apps/web/src/app/startMocks.ts', "export * from '@inventory/mock-api/node';"),
      append('apps/web/test/setup.ts', "export * from '@inventory/mock-api/browser';"),
    ],
    expect: [
      `C-13-no-mock-import: ${APP}.ts`,
      'C-13-start-mocks-browser-only: apps/web/src/app/startMocks.ts',
      'C-13-test-setup-node-only: apps/web/test/setup.ts',
    ],
  },
  {
    check: 'C-14',
    name: 'network calls outside shared/api',
    command: 'pnpm lint',
    changes: [
      add(
        `${APP}.ts`,
        "export const a = () => fetch('/api/health');",
        "export const b = () => window.fetch('/api/health');",
        "export const c = () => globalThis['fetch']('/api/health');",
        'export const d = () => new XMLHttpRequest();',
        "export const e = () => new WebSocket('ws://localhost');",
        "export const f = () => new EventSource('/api/events');",
        "export const g = () => navigator.sendBeacon('/api/events');",
      ),
    ],
    expect: [`${APP}.ts`, ...[1, 2, 3, 4, 5, 6, 7].map((line) => at(line, 'shared/api'))],
  },
  {
    check: 'C-15',
    name: 'domain folders import each other',
    command: 'pnpm arch',
    changes: [
      add('packages/domain/src/inventory/__violation__.ts', "export * from '../actions';"),
      add('packages/domain/src/actions/__violation__.ts', "export * from '../inventory';"),
    ],
    expect: [
      'C-15-domain-folders: packages/domain/src/inventory/__violation__.ts',
      'C-15-domain-folders: packages/domain/src/actions/__violation__.ts',
    ],
  },
  {
    check: 'C-16',
    name: 'a feature imports from the app layer',
    command: 'pnpm arch',
    changes: [add(`${FEATURE}.ts`, "export * from '../../app/session';")],
    expect: [`C-16-feature-shared-and-contracts-only: ${FEATURE}.ts`],
  },
  {
    check: 'C-17',
    name: 'a failing unit, contract and component test',
    command: `pnpm test ${FAILING_TESTS.join(' ')}`,
    changes: FAILING_TESTS.map((file) =>
      add(file, "import { expect, it } from 'vitest';", "it('fails', () => expect(1).toBe(2));"),
    ),
    expect: [
      'scripts/tests/__violation__.test.js',
      'packages/mock-api/test/__violation__.test.ts',
      'apps/web/test/__violation__.test.tsx',
      'apps/api/test/unit/__violation__.test.ts',
      '4 failed',
    ],
  },
  {
    check: 'C-18',
    name: 'acceptance coverage gaps and false claims',
    command: 'pnpm check:ac',
    changes: [
      {
        file: 'quality/ac-pending.json',
        // A tested, a backend-only, an unknown and a repeated ID, whatever the list holds.
        edit: (source) =>
          JSON.stringify([...JSON.parse(source), 'AC-02', 'AC-11', 'AC-99', 'AC-26', 'AC-26']),
      },
      // A criterion that no test claims and the pending list does not hold.
      append('docs/domain/acceptance-tests.md', '', '**AC-98** (none)'),
      add(
        'apps/web/test/__violation__.test.tsx',
        "it('AC-02: claimed while pending', () => {});",
        "it('AC-10: claims a backend criterion', () => {});",
      ),
    ],
    expect: [
      'AC-98: not tested and not pending',
      'AC-02: tested, so remove it from the pending list',
      'AC-10: only a backend test can verify it',
      'AC-11: backend-only ID on the pending list',
      'AC-99: unknown ID on the pending list',
      'AC-26: repeated ID on the pending list',
    ],
  },
  {
    check: 'C-24',
    name: 'DS-03 default theme classes and numeric durations',
    command: 'pnpm lint',
    changes: [
      add(
        `${APP}.tsx`,
        'export const Colour = () => <p className="bg-red-500" />;',
        'export const Size = () => <p className="text-5xl" />;',
        'export const Radius = () => <p className="rounded-lg" />;',
        'export const Shadow = () => <p className="shadow-xl" />;',
        'export const Font = () => <p className="font-serif" />;',
        'export const Breakpoint = () => <p className="sm:flex" />;',
        'export const Duration = () => <p className="duration-1000" />;',
        "export const variants = cva('text-rose-500');",
      ),
    ],
    expect: [
      `${APP}.tsx`,
      ...[1, 2, 3, 4, 5, 6, 8].map((line) => at(line, 'Unknown class')),
      at(7, 'DS-03'),
    ],
  },
  {
    check: 'C-25',
    name: 'DS-05 a new primitive used as a class and as a variable',
    command: 'pnpm lint',
    changes: [
      addToken(':root {', '--primitive-teal-500: #0f766e;'),
      add(
        INTERNAL,
        "import { cva } from 'class-variance-authority';",
        "export const classes = cva('bg-teal-500');",
        "export const variable = 'var(--primitive-teal-500)';",
      ),
    ],
    expect: [INTERNAL, at(2, 'DS-05'), `DS-05: ${INTERNAL}:3`],
  },
  {
    check: 'C-26',
    name: 'DS-07 unknown variant, class name and style on a component',
    command: 'pnpm typecheck',
    changes: [
      add(
        `${APP}.tsx`,
        "import { Button } from '../shared/design-system/ui';",
        'export const Variant = () => <Button variant="ghost">a</Button>;',
        'export const Classes = () => <Button className="p-4">b</Button>;',
        'export const Style = () => <Button style={{ margin: 0 }}>c</Button>;',
      ),
    ],
    expect: ['src/app/__violation__.tsx', ...[2, 3, 4].map(typeError)],
  },
  {
    check: 'C-27',
    name: 'DS-08 a numeric column aligned left',
    command: 'pnpm test apps/web/test/ui/Table.test.tsx',
    changes: [
      replace(`${DS}/ui/Table.tsx`, "number: 'text-right tabular-nums',", "number: 'text-left',"),
    ],
    expect: ['Table.test.tsx', 'aligns the Days column right'],
  },
  {
    check: 'C-28',
    name: 'DS-10 a failing colour pair and a colour with no pair',
    command: 'pnpm test apps/web/test/contrast.test.ts',
    changes: [
      replace(
        `${DS}/tokens.css`,
        '--color-muted-foreground: var(--primitive-gray-500);',
        '--color-muted-foreground: var(--primitive-gray-300);',
      ),
      addToken('--*: initial;', '--color-unpaired: var(--primitive-white);'),
    ],
    expect: [
      'DS-10: muted-foreground on surface is',
      'DS-10: no contrast pair or restriction for unpaired',
    ],
  },
  {
    check: 'C-29',
    name: 'DS-10 an accessibility defect in the gallery',
    command: 'pnpm test:e2e a11y',
    changes: [
      replace(
        'apps/web/src/app/gallery/Gallery.tsx',
        '<ComponentExamples />',
        '<img src="data:," />\n      <ComponentExamples />',
      ),
    ],
    expect: ['the gallery has no WCAG 2.2 A or AA violations', 'image-alt'],
  },
  {
    check: 'C-30',
    name: 'DS-11 an unannounced error view and a missing empty view',
    command: 'pnpm test apps/web/test/ui/StateView.test.tsx',
    changes: [
      replace(`${DS}/ui/StateView.tsx`, "error: 'alert'", 'error: undefined'),
      replace(`${DS}/ui/StateView.tsx`, '{text}', "{state === 'empty' ? null : text}"),
    ],
    expect: ['announces an error as an alert', 'shows the empty message'],
  },
  {
    check: 'C-31',
    name: 'DS-12 a component and a token without docs, gallery or test',
    command: 'pnpm lint',
    changes: [
      add(`${DS}/ui/Violation.tsx`, 'export const Violation = () => null;'),
      addToken('--*: initial;', '--color-violation: var(--primitive-white);'),
    ],
    expect: [
      'DS-12: Violation has no section',
      'DS-12: Violation is not used in the gallery',
      'DS-12: Violation has no test',
      'DS-12: --color-violation is not named',
    ],
  },
  {
    check: 'C-31',
    name: 'DS-12 a token the gallery does not show',
    command: 'pnpm test apps/web/test/gallery.test.tsx',
    changes: [addToken('--*: initial;', '--animate-example: none;')],
    expect: ['DS-12: the gallery does not show --animate-example'],
  },
  {
    check: 'C-32',
    name: 'a visible change to a token',
    command: 'pnpm test:visual',
    changes: [replace(`${DS}/tokens.css`, '--spacing: 0.25rem;', '--spacing: 0.3rem;')],
    expect: [
      'dashboard at 1280px matches the approved image',
      'gallery at 768px matches the approved image',
      'dashboard-1280-diff.png',
    ],
  },
  {
    check: 'C-33',
    name: 'a protected route without an isolation case',
    command: 'pnpm test packages/mock-api/test/routeTable.test.ts',
    changes: [addRoute('extra', 'GET', '/extra', true), addResolver('extra')],
    expect: ['C-33: no isolation case for the route extra'],
  },
  {
    check: 'C-34',
    name: 'a route without a handler and a handler without a route',
    command: 'pnpm test packages/mock-api/test/routeTable.test.ts',
    changes: [
      addRoute('orphan', 'GET', '/orphan', false),
      replace(
        HANDLERS,
        'export const otherHandlers: HttpHandler[] = [];',
        `export const otherHandlers: HttpHandler[] = [
  http.get('*/api/stray', () => new HttpResponse()),
];
import { http } from 'msw/http';`,
      ),
    ],
    expect: [
      'C-34: no handler for GET /api/orphan',
      'C-34: a handler without a route: GET /api/stray',
    ],
  },
  {
    check: 'C-35',
    name: 'a route that deletes',
    command: 'pnpm test packages/mock-api/test/routeTable.test.ts',
    changes: [
      addRoute('removeAction', 'DELETE', '/vehicles/:id/actions', false),
      addResolver('removeAction'),
    ],
    expect: ['C-35: DELETE /api/vehicles/:id/actions is not an allowed write'],
  },
  {
    check: 'C-36',
    name: 'a simulated criterion without the label',
    command: 'pnpm check:ac',
    changes: [
      add('apps/web/test/__violation__.test.tsx', "it('AC-22: claims it without a label', () => {});"),
    ],
    expect: ['C-36: AC-22 in apps/web/test/__violation__.test.tsx'],
  },
  {
    check: 'C-37',
    name: 'a rule that imports the mock and the app',
    command: 'pnpm arch',
    changes: [
      add(
        DOMAIN,
        "export * from '../../../mock-api/src/node';",
        "export * from '../../../../apps/web/src/app/App';",
      ),
    ],
    expect: [
      `C-37-domain-pure: ${DOMAIN} → packages/mock-api/src/node.ts`,
      `C-37-domain-pure: ${DOMAIN} → apps/web/src/app/App.tsx`,
    ],
  },
  {
    check: 'C-37',
    name: 'a rule that reads the clock, storage, network or randomness',
    command: 'pnpm lint',
    changes: [
      add(
        DOMAIN,
        'export const a = () => Date.now();',
        'export const b = () => new Date();',
        "export const c = () => localStorage.getItem('key');",
        "export const d = () => fetch('/api/health');",
        'export const e = () => Math.random();',
      ),
    ],
    expect: [DOMAIN, ...[1, 2, 3, 4, 5].map((line) => at(line, 'C-37'))],
  },
  {
    check: 'C-38',
    name: 'a missing and an invalid configuration key',
    command: 'pnpm test packages/mock-api/test/config.test.ts',
    changes: [
      {
        file: 'config/app.config.json',
        edit: (source) =>
          JSON.stringify({
            ...JSON.parse(source),
            currency: undefined,
            aging_threshold_days: -1,
          }),
      },
    ],
    expect: [
      'C-38: config/app.config.json currency',
      'C-38: config/app.config.json aging_threshold_days',
    ],
  },
  {
    check: 'C-39',
    name: 'a screen that opens without a session',
    command: 'pnpm test apps/web/test/screens.test.tsx',
    changes: [
      replace(
        `${WEB}/app/routes.tsx`,
        "{ path: '/design-system', element: <Gallery /> },",
        `{ path: '/design-system', element: <Gallery /> },
  { path: '/extra', element: <p>Extra</p> },`,
      ),
    ],
    expect: ['C-39: /extra opens without a session'],
  },
  {
    check: 'C-40',
    name: 'an accessibility defect on sign-in and on the dashboard',
    command: 'pnpm test:e2e a11y',
    changes: [
      unnamedImage('LoginRoute.tsx', '<div className="mx-auto w-full max-w-form">'),
      unnamedImage('DashboardPage.tsx', '<InventorySection view={view}'),
    ],
    expect: [
      'the sign-in screen has no WCAG 2.2 A or AA violations',
      'the dashboard has no WCAG 2.2 A or AA violations',
      'image-alt',
    ],
  },
  {
    check: 'C-41',
    name: 'dashboard buttons that Tab cannot reach',
    command: 'pnpm test:e2e keyboard',
    changes: [
      replace(
        `${DS}/ui/Button.tsx`,
        '<button type={type}',
        '<button tabIndex={-1} type={type}',
      ),
    ],
    expect: ['Tab reaches every enabled control of the dashboard'],
  },
  {
    check: 'C-42',
    name: 'a sign-out that does nothing and a panel that drops an entry',
    command: 'pnpm test:e2e journeys',
    changes: [
      replace(
        `${WEB}/features/auth/useLogout.ts`,
        'onSuccess: onSignedOut,',
        'onSuccess: () => void onSignedOut,',
      ),
      replace(
        `${WEB}/features/data-quality/DqPanel.tsx`,
        'data.data.importExceptions.map(',
        'data.data.importExceptions.slice(1).map(',
      ),
    ],
    expect: [
      'J1: sign in, read the dashboard, filter, log an action and sign out',
      'J3: the data-quality panel lists every code and import exception',
      '2 failed',
    ],
  },
  {
    check: 'C-43',
    name: 'a form that neither guards nor disables while saving',
    command: 'pnpm test apps/web/test/actionForm.test.tsx',
    changes: [
      replace(
        `${WEB}/features/vehicle/useLogAction.ts`,
        'if (client.isMutating({ mutationKey }) > 0) return;',
        '',
      ),
      replace(`${WEB}/features/vehicle/ActionForm.tsx`, 'disabled={saving}>', '>'),
    ],
    expect: ['C-43: creates one event however often the button is pressed'],
  },
  {
    check: 'C-44',
    name: 'an accessibility defect on a vehicle',
    command: 'pnpm test:e2e a11y',
    changes: [unnamedImage('VehiclePage.tsx', '<TextLink to={dashboardAddress(state)}>')],
    expect: [
      'a vehicle has no WCAG 2.2 A or AA violations, also with errors and history',
      'image-alt',
    ],
  },
  {
    check: 'C-44',
    name: 'links that Tab cannot reach',
    command: 'pnpm test:e2e keyboard',
    changes: [
      replace(`${DS}/ui/TextLink.tsx`, '<Link to={to}', '<Link tabIndex={-1} to={to}'),
    ],
    expect: ['Tab reaches every enabled control of a vehicle'],
  },
  {
    check: 'C-45',
    name: "another store's vehicle shown, and a form on a vehicle that is not aging",
    command: 'pnpm test:e2e journeys',
    changes: [
      replace(
        'packages/mock-api/src/routes/vehicle.ts',
        'const vehicle = agedVehicles(context, data).find(',
        'const vehicle = agedVehicles(context, { ...data, vehicles: () => context.loaded().vehicles }).find(',
      ),
      replace(
        `${WEB}/features/vehicle/VehicleSection.tsx`,
        '{detail.canLogAction ? (',
        '{detail ? (',
      ),
    ],
    expect: [
      "J2: a store A manager sees a store B vehicle's address as not found",
      'J4: a vehicle that is not aging offers no action form',
      '2 failed',
    ],
  },
  {
    check: 'C-46',
    name: 'a failing database test',
    command: 'pnpm test:api',
    changes: [
      add(
        'apps/api/test/integration/__violation__.test.ts',
        "import { expect, it } from 'vitest';",
        "it('fails', () => expect(1).toBe(2));",
      ),
    ],
    expect: ['apps/api/test/integration/__violation__.test.ts', '1 failed'],
  },
  {
    check: 'C-47',
    name: 'a deep import into a backend module',
    command: 'pnpm arch',
    changes: [
      target('modules/inventory/__violation__target'),
      importer('modules/actions/__violation__', '../inventory/__violation__target'),
      importer('app/__violation__', '../modules/inventory/__violation__target'),
    ],
    expect: [
      `C-47-module-entry-only: ${API}/modules/actions/__violation__.ts`,
      `C-47-outside-entry-only: ${API}/app/__violation__.ts`,
    ],
  },
  {
    check: 'C-48',
    name: 'backend imports against the module directions',
    command: 'pnpm arch',
    changes: [
      ...['auth', 'inventory', 'actions'].map((name) =>
        target(`modules/${name}/__violation__target`),
      ),
      target('app/__violation__target'),
      importer('modules/inventory/__violation__', '../actions/__violation__target'),
      importer('modules/auth/__violation__', '../inventory/__violation__target'),
      importer('modules/seed/__violation__', '../actions/__violation__target'),
      importer('modules/actions/__violation__', '../seed/__violation__target'),
      target('modules/seed/__violation__target'),
      importer('shared/__violation__', '../modules/auth/__violation__target'),
      importer('modules/auth/__violation__app', '../../app/__violation__target'),
    ],
    expect: [
      `C-48-module-imports-none: ${API}/modules/inventory/__violation__.ts`,
      `C-48-module-imports-none: ${API}/modules/auth/__violation__.ts`,
      `C-48-seed-direction: ${API}/modules/seed/__violation__.ts`,
      `C-48-actions-direction: ${API}/modules/actions/__violation__.ts`,
      `C-48-shared-is-inner: ${API}/shared/__violation__.ts`,
      `C-48-module-below-app: ${API}/modules/auth/__violation__app.ts`,
    ],
  },
  {
    check: 'C-49',
    name: 'an inner layer importing an outer layer',
    command: 'pnpm arch',
    changes: [
      target('modules/actions/infrastructure/__violation__target'),
      target('modules/actions/http/__violation__target'),
      importer(
        'modules/actions/application/__violation__',
        '../infrastructure/__violation__target',
        '../http/__violation__target',
      ),
      importer('modules/actions/infrastructure/__violation__', '../http/__violation__target'),
    ],
    expect: [
      `C-49-application-inward: ${API}/modules/actions/application/__violation__.ts → ${API}/modules/actions/infrastructure/`,
      `C-49-application-inward: ${API}/modules/actions/application/__violation__.ts → ${API}/modules/actions/http/`,
      `C-49-infrastructure-inward: ${API}/modules/actions/infrastructure/__violation__.ts`,
    ],
  },
  {
    check: 'C-50',
    name: 'the database reached outside the data layer',
    command: 'pnpm arch',
    changes: [
      importer('app/__violation__', 'pg'),
      importer('modules/actions/application/__violation__', 'drizzle-orm'),
      importer('modules/actions/http/__violation__', '../../../shared/db/client'),
      importer('modules/actions/__violation__', '../../shared/db/client'),
    ],
    expect: [
      `C-50-database-library: ${API}/app/__violation__.ts`,
      `C-50-database-library: ${API}/modules/actions/application/__violation__.ts`,
      `C-50-database-layer: ${API}/modules/actions/http/__violation__.ts`,
      `C-50-database-layer: ${API}/modules/actions/__violation__.ts`,
    ],
  },
  {
    check: 'C-51',
    name: "a module reading another owner's tables",
    command: 'pnpm arch',
    changes: [
      target('shared/db/schema/__violation__'),
      importer(
        'modules/actions/infrastructure/__violation__',
        '../../../shared/db/schema/__violation__',
        '../../../shared/db/schema/index',
      ),
    ],
    expect: [
      `C-51-own-tables: ${API}/modules/actions/infrastructure/__violation__.ts → ${API}/shared/db/schema/__violation__.ts`,
      `C-51-own-tables: ${API}/modules/actions/infrastructure/__violation__.ts → ${API}/shared/db/schema/index.ts`,
    ],
  },
  {
    check: 'C-52',
    name: 'the app, shared code and a module importing the seed tool',
    command: 'pnpm arch',
    changes: [
      add(`${API}/modules/seed/index.__violation__.ts`, 'export {};'),
      importer('app/__violation__', '../modules/seed/index.__violation__'),
      importer('shared/__violation__', '../modules/seed/index.__violation__'),
      importer('modules/actions/__violation__', '../seed/index.__violation__'),
    ],
    expect: [
      `C-52-seed-is-cli-only: ${API}/app/__violation__.ts`,
      `C-52-seed-is-cli-only: ${API}/shared/__violation__.ts`,
      `C-52-seed-is-cli-only: ${API}/modules/actions/__violation__.ts`,
    ],
  },
  {
    check: 'C-53',
    name: 'the web app importing the backend',
    command: 'pnpm arch',
    changes: [add(`${APP}.ts`, "export * from '../../../api/src/app/server';")],
    expect: [`C-53-web-no-api: ${APP}.ts`],
  },
  {
    check: 'C-54',
    name: "the backend importing business rules outside the shared folder and a module's own",
    command: 'pnpm arch',
    changes: [
      importer('modules/inventory/__violation__', '@inventory/domain/actions'),
      importer('modules/actions/__violation__', '@inventory/domain/inventory'),
      importer('app/__violation__', '@inventory/domain'),
    ],
    expect: [
      `C-54-domain-own-folder: ${API}/modules/inventory/__violation__.ts`,
      `C-54-domain-own-folder: ${API}/modules/actions/__violation__.ts`,
      `C-54-domain-shared-only: ${API}/app/__violation__.ts`,
    ],
  },
  {
    check: 'C-55',
    name: 'backend coverage gaps, bad pending entries and a simulated backend test',
    command: 'pnpm check:ac',
    changes: [
      {
        file: 'quality/ac-pending-api.json',
        // A tested, an unknown, an untracked and a repeated ID, whatever the list holds.
        edit: (source) =>
          JSON.stringify([...JSON.parse(source), 'AC-01', 'AC-99', 'AC-03', 'AC-26', 'AC-26']),
      },
      // The only tests of one criterion lose its ID, so nothing covers it.
      replace('apps/api/test/integration/loadSeed.test.ts', /AC-33:/g, 'XX-33:'),
      add(
        `apps/api/test/unit/__violation__.test.ts`,
        "it('AC-01: (simulated) claimed while pending', () => {});",
      ),
      add('apps/api/test/unit/__violation__.spec.ts', 'export {};'),
    ],
    expect: [
      'AC-33: no backend test and not pending for the backend',
      'AC-99: unknown ID on the backend pending list',
      'AC-03: not tracked for the backend',
      'AC-26: repeated ID on the backend pending list',
      'AC-01: tested in apps/api, so remove it from the backend pending list',
      'C-55: AC-01 in apps/api/test/unit/__violation__.test.ts',
      'C-55: apps/api/test/unit/__violation__.spec.ts: no test run includes it',
    ],
  },
  {
    check: 'C-56',
    name: 'a route outside the registry, open without being allowed and without isolation',
    command: 'pnpm test apps/api/test/unit/routeTable.test.ts',
    changes: [
      replace(
        `${API}/app/server.ts`,
        'registerHealth(app, ping);',
        `registerHealth(app, ping);
  app.get('/api/__violation__', { config: { public: true } }, () => 'open');
  app.get('/api/__violation__/closed', () => 'closed');`,
      ),
    ],
    expect: [
      'C-56: GET /api/__violation__ is not in the route registry',
      'C-56: GET /api/__violation__ is open without a session',
      'C-56: no isolation case for the route GET /api/__violation__/closed',
    ],
  },
  {
    check: 'C-57',
    name: 'a production build that holds the mock',
    command: 'pnpm check:build',
    changes: [
      // Turns the mock on for every build, as the earlier delivery did.
      add('apps/web/.env.production', 'VITE_API_MODE=mock'),
    ],
    expect: ['C-57: assets/', 'mock code in the production build'],
  },
  {
    check: 'C-58',
    name: 'containers in which no one can sign in',
    command: 'pnpm test:smoke',
    changes: [
      // A cookie for HTTPS only, while the containers serve HTTP.
      replace('docker-compose.yml', "COOKIE_SECURE: 'false'", "COOKIE_SECURE: 'true'"),
    ],
    expect: ['J1: sign in, read the dashboard, filter, log an action and sign out', '2 failed'],
  },
];
