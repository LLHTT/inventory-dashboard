// Every acceptance criterion is tested or pending, and mocked ones say so.
// The backend is tracked apart: only a test under apps/api counts for it.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import ts from 'typescript';
import { isMain, report, root, sourceFiles } from '../lib/files.js';

// Nothing but the backend can verify these, so only its tests count for them.
export const BACKEND_ONLY = ['AC-10', 'AC-11', 'AC-12', 'AC-33'];
// Verified against the mock in place of the backend (docs/frontend-plan.md §6).
export const SIMULATED = [
  'AC-01',
  'AC-02',
  'AC-04',
  'AC-06',
  'AC-08',
  'AC-09',
  'AC-13',
  'AC-14',
  'AC-16',
  'AC-17',
  'AC-18',
  'AC-19',
  'AC-20',
  'AC-21',
  'AC-22',
  'AC-23',
  'AC-24',
  'AC-25',
  'AC-26',
  'AC-27',
  'AC-28',
  'AC-29',
  'AC-30',
  'AC-31',
  'AC-32',
  'AC-34',
  'AC-35',
  'AC-36',
];
// To verify against the backend (docs/backend-plan.md §6). Each leaves
// quality/ac-pending-api.json when a test under apps/api covers it.
export const BACKEND = [
  // Phase 8
  'AC-10',
  'AC-11',
  'AC-12',
  'AC-33',
  // Phase 9
  'AC-22',
  // Phase 10
  'AC-01',
  'AC-02',
  'AC-04',
  'AC-06',
  'AC-13',
  'AC-14',
  'AC-16',
  'AC-17',
  'AC-18',
  'AC-19',
  'AC-20',
  'AC-32',
  'AC-35',
  // Phase 11
  'AC-08',
  'AC-09',
  'AC-23',
  'AC-24',
  'AC-25',
  'AC-26',
  'AC-27',
  'AC-28',
  'AC-29',
  'AC-30',
  'AC-31',
  'AC-34',
  'AC-36',
];
const BACKEND_FILE = /^apps\/api\//;
// What vitest.config.ts and vitest.api.config.ts run.
const BACKEND_RUN = /^apps\/api\/(?:src|test)\/.+\.test\.ts$/;
const NAMED_AS_TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/;
const TEST_FILE = /^(?:apps|packages)\/.+\.(?:test|spec)\.tsx?$/;
// A test name that starts with an ID: it('AC-01: …') or it.each(rows)('AC-01: …').
// The first group is the quote, the second the whole name, the third the ID.
const NAME = String.raw`(['"\x60])((AC-\d{2})\b(?:(?!\1)[\s\S])*)`;
const TITLES = [
  new RegExp(String.raw`\b(?:it|test)(?:\.\w+)*\s*\(\s*` + NAME, 'g'),
  new RegExp(
    String.raw`\b(?:it|test)(?:\.\w+)*\.(?:each|for)\s*\([\s\S]*?\)\s*\(\s*` + NAME,
    'g',
  ),
];

export function knownIds(acceptanceTests) {
  return [...acceptanceTests.matchAll(/^\*\*(AC-\d{2})\*\*/gm)].map((match) => match[1]);
}

/** The compiler drops every comment and keeps every string, which a pattern cannot. */
function withoutComments(source, file) {
  return ts.transpileModule(source, {
    fileName: file,
    compilerOptions: {
      removeComments: true,
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.Preserve,
    },
  }).outputText;
}

function testNames(source, file) {
  const code = withoutComments(source, file);
  return TITLES.flatMap((pattern) =>
    [...code.matchAll(pattern)].map(([, , name, id]) => ({ name, id })),
  );
}

export const testedIds = (source, file = 'a.test.ts') =>
  testNames(source, file).map((test) => test.id);

/**
 * C-36: a criterion verified against the mock is labelled as simulated.
 * C-55: a test of the backend is never labelled so.
 */
export function findUnlabelled(file, source) {
  if (BACKEND_FILE.test(file)) {
    return testNames(source, file)
      .filter(({ name }) => name.includes('(simulated)'))
      .map(({ id }) => `C-55: ${id} in ${file}: a backend test must not say (simulated)`);
  }
  return testNames(source, file)
    .filter(({ id, name }) => SIMULATED.includes(id) && !name.includes('(simulated)'))
    .map(({ id }) => `C-36: ${id} in ${file}: the test name must say (simulated)`);
}

/** `tested` holds the IDs of the tests outside apps/api. */
export function checkCoverage({ known, pending, tested, backendTested }) {
  const errors = [];
  const testedSet = new Set(tested);
  const backendSet = new Set(backendTested);
  const pendingSet = new Set(pending);

  pending.forEach((id, index) => {
    if (!known.includes(id)) errors.push(`${id}: unknown ID on the pending list`);
    if (BACKEND_ONLY.includes(id)) errors.push(`${id}: backend-only ID on the pending list`);
    if (pending.indexOf(id) !== index) errors.push(`${id}: repeated ID on the pending list`);
  });
  for (const id of new Set([...testedSet, ...backendSet])) {
    if (!known.includes(id)) errors.push(`${id}: unknown ID in a test name`);
  }
  for (const id of testedSet) {
    if (BACKEND_ONLY.includes(id)) {
      errors.push(`${id}: only a backend test can verify it, but another test claims it`);
    } else if (pendingSet.has(id)) {
      errors.push(`${id}: tested, so remove it from the pending list`);
    }
  }
  for (const id of known) {
    // The backend check below accounts for the backend-only criteria.
    if (!BACKEND_ONLY.includes(id) && !pendingSet.has(id) && !testedSet.has(id)) {
      errors.push(`${id}: not tested and not pending`);
    }
  }
  return errors;
}

/** C-55: a backend test file that no run includes would claim criteria it never proves. */
export function findNeverRun(files) {
  return files
    .filter((file) => BACKEND_FILE.test(file) && NAMED_AS_TEST.test(file))
    .filter((file) => !BACKEND_RUN.test(file))
    .map(
      (file) =>
        `C-55: ${file}: no test run includes it; name it *.test.ts under apps/api/src or test`,
    );
}

/** C-55: each tracked criterion has a backend test or is pending for the backend. */
export function checkBackendCoverage({ known, tracked, pending, tested }) {
  const errors = [];
  const testedSet = new Set(tested);

  pending.forEach((id, index) => {
    if (!known.includes(id)) errors.push(`${id}: unknown ID on the backend pending list`);
    else if (!tracked.includes(id)) errors.push(`${id}: not tracked for the backend`);
    if (pending.indexOf(id) !== index) {
      errors.push(`${id}: repeated ID on the backend pending list`);
    }
  });
  for (const id of tracked) {
    if (testedSet.has(id) && pending.includes(id)) {
      errors.push(`${id}: tested in apps/api, so remove it from the backend pending list`);
    }
    if (!testedSet.has(id) && !pending.includes(id)) {
      errors.push(`${id}: no backend test and not pending for the backend`);
    }
  }
  return errors;
}

if (isMain(import.meta.url)) {
  const read = (file) => readFileSync(resolve(root, file), 'utf8');
  const known = knownIds(read('docs/domain/acceptance-tests.md'));
  const pending = JSON.parse(read('quality/ac-pending.json'));
  const all = sourceFiles();
  const files = all.filter((file) => TEST_FILE.test(file));
  const tested = files
    .filter((file) => !BACKEND_FILE.test(file))
    .flatMap((file) => testedIds(read(file), file));
  const backendPending = JSON.parse(read('quality/ac-pending-api.json'));
  const backendTested = files
    .filter((file) => BACKEND_RUN.test(file))
    .flatMap((file) => testedIds(read(file), file));

  const errors = known.length
    ? [
        ...checkCoverage({ known, pending, tested, backendTested }),
        ...checkBackendCoverage({
          known,
          tracked: BACKEND,
          pending: backendPending,
          tested: backendTested,
        }),
        ...files.flatMap((file) => findUnlabelled(file, read(file))),
        ...findNeverRun(all),
      ]
    : ['No criteria found in docs/domain/acceptance-tests.md'];
  const inScope = known.filter((id) => !BACKEND_ONLY.includes(id));
  console.log(
    `Acceptance criteria: ${inScope.filter((id) => tested.includes(id)).length} covered, ` +
      `${new Set(pending).size} pending, ${BACKEND_ONLY.length} for the backend only`,
  );
  console.log(
    `Backend criteria: ${BACKEND.filter((id) => backendTested.includes(id)).length} covered, ` +
      `${new Set(backendPending).size} pending`,
  );
  report('Acceptance coverage', errors);
}
