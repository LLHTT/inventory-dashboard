// Proves that each check still rejects a deliberate violation.
// Changes files, runs the owning command, then restores them.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { stripVTControlCharacters } from 'node:util';
import cases from '../quality/violations/cases.js';
import { root } from './lib/files.js';
import { selectShard } from './lib/shard.js';

// C-19 to C-23 are shown once by hand (specs/001-phase-1-guardrails).
const REQUIRED = Array.from({ length: 45 }, (_, i) => i + 1)
  .filter((n) => n <= 18 || n >= 24)
  .map((n) => `C-${String(n).padStart(2, '0')}`);

let undo = [];
function restore() {
  for (const step of undo.reverse()) step();
  undo = [];
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    restore();
    process.exit(1);
  });
}

function apply({ file, content, edit }) {
  const path = resolve(root, file);
  if (existsSync(path)) {
    const original = readFileSync(path, 'utf8');
    if (!edit) throw new Error(`${file} already exists; a case may only add or edit files.`);
    undo.push(() => writeFileSync(path, original));
    const changed = edit(original);
    if (changed === original) throw new Error(`The edit of ${file} changed nothing.`);
    writeFileSync(path, changed);
  } else {
    const created = mkdirSync(dirname(path), { recursive: true });
    undo.push(() => rmSync(created ?? path, { recursive: true, force: true }));
    writeFileSync(path, content);
  }
}

function run(command) {
  return new Promise((done) => {
    const child = spawn(command, {
      cwd: root,
      shell: true,
      env: { ...process.env, FORCE_COLOR: '0' },
    });
    let output = '';
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (status) => done({ status, output: stripVTControlCharacters(output) }));
  });
}

const missing = REQUIRED.filter((id) => !cases.some((item) => item.check === id));
const checkScript = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).scripts.check;
const steps = checkScript.split(' && ');
// Browser checks may name test files after the command.
const isBrowser = (command) => /^pnpm test:(e2e|visual)( |$)/.test(command);
const unowned = cases.filter((item) => !steps.includes(item.command) && !isBrowser(item.command));
if (missing.length || unowned.length) {
  if (missing.length) console.error(`No violation case for: ${missing.join(', ')}`);
  for (const item of unowned) {
    console.error(`${item.check}: "${item.command}" is not a step of pnpm check or a browser test`);
  }
  process.exit(1);
}

// CI runs the cases in parallel parts; without the variable, all of them run.
const selected = selectShard(cases, process.env.VIOLATION_SHARD);
const browserCommands = new Set(selected.map((item) => item.command).filter(isBrowser));
for (const command of ['pnpm check', ...browserCommands]) {
  console.log(`Confirming that ${command} passes before any violation…`);
  const baseline = await run(command);
  if (baseline.status !== 0) {
    console.error(baseline.output);
    console.error(`${command} must pass first.`);
    process.exit(1);
  }
}

let failures = 0;
for (const item of selected) {
  let result;
  try {
    item.changes.forEach(apply);
    result = await run(item.command);
  } finally {
    restore();
  }
  const absent = item.expect.filter((expected) =>
    expected instanceof RegExp ? !expected.test(result.output) : !result.output.includes(expected),
  );
  if (result.status !== 0 && absent.length === 0) {
    console.log(`rejected  ${item.check}  ${item.name}`);
  } else {
    failures += 1;
    console.error(`FAILED    ${item.check}  ${item.name}`);
    if (result.status === 0) console.error(`  "${item.command}" passed`);
    for (const expected of absent) console.error(`  missing from output: ${expected}`);
    console.error(result.output);
  }
}
console.log(
  `${selected.length - failures} of ${selected.length} violations rejected` +
    ` (${cases.length} in all).`,
);
process.exitCode = failures ? 1 : 0;
