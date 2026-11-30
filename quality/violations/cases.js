// One deliberate violation for each check C-01 to C-18 (spec: Check Inventory).
// Comments that disable checks are built from parts so the scan does not flag this file.

const lines = (...text) => `${text.join('\n')}\n`;
const add = (file, ...text) => ({ file, content: lines(...text) });
const append = (file, ...text) => ({ file, edit: (source) => source + lines(...text) });
/** ESLint reports "line:column  error  message  rule". */
const at = (line, text) => new RegExp(`^\\s*${line}:\\d+\\s+(?:error|warning)\\s+.*${text}`, 'm');

const APP = 'apps/web/src/app/__violation__';
const FEATURE = 'apps/web/src/features/__violation__/index';

export default [
  {
    check: 'C-01',
    name: 'type error',
    command: 'pnpm typecheck',
    changes: [add(`${APP}.ts`, "export const count: number = 'many';")],
    expect: ['src/app/__violation__.ts', 'TS2322'],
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
    changes: [add(`${FEATURE}.ts`, "export * from '../health';")],
    expect: [`C-10-no-cross-feature: ${FEATURE}.ts`],
  },
  {
    check: 'C-11',
    name: 'a deep import into a feature',
    command: 'pnpm arch',
    changes: [add(`${APP}.ts`, "export * from '../features/health/useHealth';")],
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
    changes: [add(`${FEATURE}.ts`, "export * from '../../app/providers';")],
    expect: [`C-16-feature-shared-and-contracts-only: ${FEATURE}.ts`],
  },
  {
    check: 'C-17',
    name: 'a failing unit, contract and component test',
    command: 'pnpm test',
    changes: [
      'scripts/tests/__violation__.test.js',
      'packages/mock-api/test/__violation__.test.ts',
      'apps/web/test/__violation__.test.tsx',
    ].map((file) =>
      add(file, "import { expect, it } from 'vitest';", "it('fails', () => expect(1).toBe(2));"),
    ),
    expect: [
      'scripts/tests/__violation__.test.js',
      'packages/mock-api/test/__violation__.test.ts',
      'apps/web/test/__violation__.test.tsx',
      '3 failed',
    ],
  },
  {
    check: 'C-18',
    name: 'acceptance coverage gaps and false claims',
    command: 'pnpm check:ac',
    changes: [
      {
        file: 'quality/ac-pending.json',
        // Drop AC-01; add a deferred, an unknown and a repeated ID.
        edit: (source) =>
          JSON.stringify([
            ...JSON.parse(source).filter((id) => id !== 'AC-01'),
            'AC-11',
            'AC-99',
            'AC-03',
          ]),
      },
      add(
        'apps/web/test/__violation__.test.tsx',
        "it('AC-02: claimed while pending', () => {});",
        "it('AC-10: claims a deferred criterion', () => {});",
      ),
    ],
    expect: [
      'AC-01: not tested and not pending',
      'AC-02: tested, so remove it from the pending list',
      'AC-10: deferred, but a test claims it',
      'AC-11: deferred ID on the pending list',
      'AC-99: unknown ID on the pending list',
      'AC-03: repeated ID on the pending list',
    ],
  },
];
