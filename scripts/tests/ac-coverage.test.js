import { describe, expect, it } from 'vitest';
import {
  BACKEND,
  checkBackendCoverage,
  checkCoverage,
  findNeverRun,
  findUnlabelled,
  knownIds,
  testedIds,
} from '../checks/ac-coverage.js';

const known = ['AC-01', 'AC-02', 'AC-10'];

describe('acceptance coverage', () => {
  it('reads IDs from the criterion headings only', () => {
    expect(knownIds('**AC-01** (BR-06)\nsee AC-05\n**AC-02**')).toEqual(['AC-01', 'AC-02']);
  });

  it('counts only test names that start with an ID', () => {
    const source = [
      "it('AC-01: shows it', fn)",
      'test("AC-02: also", fn)',
      "it.each([[1], [2]])('AC-03: row %s', fn)",
      "it('covers AC-04 later', fn)",
      "describe('AC-05', fn)",
    ].join('\n');
    expect(testedIds(source).sort()).toEqual(['AC-01', 'AC-02', 'AC-03']);
  });

  it.each([
    "// it('AC-01: off', fn)",
    "/*\nit('AC-01: off', fn);\n*/",
    "foo(); /* test('AC-01: off', fn) */",
    "it.each(rows)('plain %s', fn);\n// it.each(rows)('AC-01: off', fn);",
    "it.each(rows)('plain %s', fn);\n// foo()('AC-01: off', fn);",
  ])('does not count a commented-out test: %j', (source) => {
    expect(testedIds(source)).toEqual([]);
  });

  it.each([
    "describe('x', () => it('AC-01: inside', fn));",
    "setUp(); test('AC-01: after another call', fn);",
    "const url = 'http://localhost'; it('AC-01: after slashes in a string', fn);",
    "const glob = 'a/*'; it('AC-01: after a comment mark in a string', fn); // */",
  ])('counts a live test anywhere in a line: %j', (source) => {
    expect(testedIds(source)).toEqual(['AC-01']);
  });

  it('reads a test beside JSX', () => {
    const source = "it('AC-01: renders', () => render(<p>// not a comment</p>));";

    expect(testedIds(source, 'a.test.tsx')).toEqual(['AC-01']);
  });

  it('accepts criteria that are tested, pending or verified by the backend only', () => {
    const input = { known, pending: ['AC-02'], tested: ['AC-01'], backendTested: ['AC-10'] };

    expect(checkCoverage(input)).toEqual([]);
  });

  it('does not count a backend test for a criterion that other tests can verify', () => {
    const input = { known, pending: [], tested: ['AC-01'], backendTested: ['AC-02'] };

    expect(checkCoverage(input)).toEqual(['AC-02: not tested and not pending']);
  });

  it.each([
    [{ pending: [], tested: ['AC-01'] }, 'AC-02: not tested and not pending'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-01'] }, 'AC-01: tested, so remove it'],
    [
      { pending: ['AC-01', 'AC-02'], tested: ['AC-10'] },
      'AC-10: only a backend test can verify it',
    ],
    [{ pending: ['AC-01', 'AC-02', 'AC-10'], tested: [] }, 'AC-10: backend-only ID'],
    [{ pending: ['AC-01', 'AC-02', 'AC-77'], tested: [] }, 'AC-77: unknown ID on'],
    [{ pending: ['AC-01', 'AC-02', 'AC-02'], tested: [] }, 'AC-02: repeated ID'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-88'] }, 'AC-88: unknown ID in a test'],
  ])('rejects %o', (input, message) => {
    const errors = checkCoverage({ known, backendTested: [], ...input });

    expect(errors.join('\n')).toContain(message);
  });
});

describe('simulated labels', () => {
  it('accepts labelled and unmocked criteria', () => {
    const source = [
      "it('AC-22: (simulated) refuses it', fn)",
      "it.each([[1]])('AC-23: (simulated) %s', fn)",
      "it('AC-03: a domain rule', fn)",
    ].join('\n');

    expect(findUnlabelled('a.test.ts', source)).toEqual([]);
  });

  it.each([
    "it('AC-22: refuses it', fn)",
    'test("AC-22: refuses it", fn)',
    "it.each([[1]])('AC-22: row %s', fn)",
    "it('AC-22: refuses a manager\\'s call', fn); it('(simulated)', fn)",
  ])('rejects %s', (source) => {
    expect(findUnlabelled('a.test.ts', source)).toEqual([
      'C-36: AC-22 in a.test.ts: the test name must say (simulated)',
    ]);
  });
});

describe('backend coverage', () => {
  const tracked = ['AC-01', 'AC-02'];
  const all = ['AC-01', 'AC-02', 'AC-03'];

  it('tracks the 31 criteria of the backend plan §6', () => {
    const phases = [
      [10, 11, 12, 33],
      [22],
      [1, 2, 4, 6, 13, 14, 16, 17, 18, 19, 20, 32, 35],
      [8, 9, 23, 24, 25, 26, 27, 28, 29, 30, 31, 34, 36],
    ];
    const ids = phases.flat().map((n) => `AC-${String(n).padStart(2, '0')}`);

    expect([...BACKEND].sort()).toEqual(ids.sort());
    expect(BACKEND).toHaveLength(31);
  });

  it('accepts criteria that a backend test covers or that are pending', () => {
    const input = { known: all, tracked, pending: ['AC-02'], tested: ['AC-01', 'AC-03'] };

    expect(checkBackendCoverage(input)).toEqual([]);
  });

  it.each([
    [{ pending: ['AC-01'], tested: [] }, 'AC-02: no backend test and not pending'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-01'] }, 'AC-01: tested in apps/api, so'],
    [{ pending: ['AC-01', 'AC-02', 'AC-77'], tested: [] }, 'AC-77: unknown ID on'],
    [{ pending: ['AC-01', 'AC-02', 'AC-03'], tested: [] }, 'AC-03: not tracked for the backend'],
    [{ pending: ['AC-01', 'AC-02', 'AC-02'], tested: [] }, 'AC-02: repeated ID on'],
  ])('rejects %o', (input, message) => {
    const errors = checkBackendCoverage({ known: all, tracked, ...input });

    expect(errors.join('\n')).toContain(message);
  });

  it('needs no label on a backend test of a mocked criterion', () => {
    const source = "it('AC-22: refuses it', fn)";

    expect(findUnlabelled('apps/api/test/integration/a.test.ts', source)).toEqual([]);
  });

  it('rejects a backend test that calls itself simulated', () => {
    const source = "it('AC-03: (simulated) a rule', fn)";

    expect(findUnlabelled('apps/api/test/unit/a.test.ts', source)).toEqual([
      'C-55: AC-03 in apps/api/test/unit/a.test.ts: a backend test must not say (simulated)',
    ]);
  });
});

describe('backend test files', () => {
  it('accepts the files that a backend test run includes', () => {
    const files = [
      'apps/api/test/unit/a.test.ts',
      'apps/api/test/integration/deep/b.test.ts',
      'apps/api/src/modules/actions/c.test.ts',
      'apps/api/test/integration/globalSetup.ts',
      'apps/web/e2e/d.spec.ts',
    ];

    expect(findNeverRun(files)).toEqual([]);
  });

  it.each([
    'apps/api/test/integration/seed.spec.ts',
    'apps/api/test/unit/reload.test.tsx',
    'apps/api/test/unit/reload.test.js',
    'apps/api/seed.test.ts',
    'apps/api/scripts/seed.test.ts',
  ])('rejects %s, which no run includes', (file) => {
    expect(findNeverRun([file])).toEqual([
      `C-55: ${file}: no test run includes it; name it *.test.ts under apps/api/src or test`,
    ]);
  });
});
