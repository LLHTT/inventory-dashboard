import { describe, expect, it } from 'vitest';
import {
  checkCoverage,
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

  it('accepts criteria that are tested, pending or deferred', () => {
    expect(checkCoverage({ known, pending: ['AC-02'], tested: ['AC-01'] })).toEqual([]);
  });

  it.each([
    [{ pending: [], tested: ['AC-01'] }, 'AC-02: not tested and not pending'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-01'] }, 'AC-01: tested, so remove it'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-10'] }, 'AC-10: deferred, but a test claims it'],
    [{ pending: ['AC-01', 'AC-02', 'AC-10'], tested: [] }, 'AC-10: deferred ID'],
    [{ pending: ['AC-01', 'AC-02', 'AC-77'], tested: [] }, 'AC-77: unknown ID on'],
    [{ pending: ['AC-01', 'AC-02', 'AC-02'], tested: [] }, 'AC-02: repeated ID'],
    [{ pending: ['AC-01', 'AC-02'], tested: ['AC-88'] }, 'AC-88: unknown ID in a test'],
  ])('rejects %o', (input, message) => {
    expect(checkCoverage({ known, ...input }).join('\n')).toContain(message);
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
