// Every acceptance criterion is tested, pending or deferred.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isMain, report, root, sourceFiles } from '../lib/files.js';

export const DEFERRED = ['AC-10', 'AC-11', 'AC-12', 'AC-33'];
const TEST_FILE = /^(?:apps|packages)\/.+\.(?:test|spec)\.tsx?$/;
// A test name that starts with an ID: it('AC-01: …') or it.each(rows)('AC-01: …').
const TITLES = [
  /\b(?:it|test)(?:\.\w+)*\s*\(\s*['"`](AC-\d{2})\b/g,
  /\b(?:it|test)(?:\.\w+)*\.(?:each|for)\s*\([\s\S]*?\)\s*\(\s*['"`](AC-\d{2})\b/g,
];

export function knownIds(acceptanceTests) {
  return [...acceptanceTests.matchAll(/^\*\*(AC-\d{2})\*\*/gm)].map((match) => match[1]);
}

export function testedIds(source) {
  return TITLES.flatMap((pattern) => [...source.matchAll(pattern)].map((match) => match[1]));
}

export function checkCoverage({ known, pending, tested }) {
  const errors = [];
  const testedSet = new Set(tested);
  const pendingSet = new Set(pending);

  pending.forEach((id, index) => {
    if (!known.includes(id)) errors.push(`${id}: unknown ID on the pending list`);
    if (DEFERRED.includes(id)) errors.push(`${id}: deferred ID on the pending list`);
    if (pending.indexOf(id) !== index) errors.push(`${id}: repeated ID on the pending list`);
  });
  for (const id of testedSet) {
    if (DEFERRED.includes(id)) errors.push(`${id}: deferred, but a test claims it`);
    else if (!known.includes(id)) errors.push(`${id}: unknown ID in a test name`);
    else if (pendingSet.has(id)) errors.push(`${id}: tested, so remove it from the pending list`);
  }
  for (const id of known) {
    if (!DEFERRED.includes(id) && !pendingSet.has(id) && !testedSet.has(id)) {
      errors.push(`${id}: not tested and not pending`);
    }
  }
  return errors;
}

if (isMain(import.meta.url)) {
  const read = (file) => readFileSync(resolve(root, file), 'utf8');
  const known = knownIds(read('docs/domain/acceptance-tests.md'));
  const pending = JSON.parse(read('quality/ac-pending.json'));
  const tested = sourceFiles()
    .filter((file) => TEST_FILE.test(file))
    .flatMap((file) => testedIds(read(file)));

  const errors = known.length
    ? checkCoverage({ known, pending, tested })
    : ['No criteria found in docs/domain/acceptance-tests.md'];
  const inScope = known.filter((id) => !DEFERRED.includes(id));
  console.log(
    `Acceptance criteria: ${inScope.filter((id) => tested.includes(id)).length} covered, ` +
      `${new Set(pending).size} pending, ${DEFERRED.length} deferred`,
  );
  report('Acceptance coverage', errors);
}
