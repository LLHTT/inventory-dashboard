import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { stopDecision } from '../../.claude/hooks/check-on-stop.js';
import { root } from '../lib/files.js';

const probe = resolve(root, 'apps/web/src/app/__hook_probe__.tsx');
afterAll(() => rmSync(probe, { force: true }));

function editHook(input) {
  return spawnSync(process.execPath, ['.claude/hooks/lint-edited.js'], {
    cwd: root,
    encoding: 'utf8',
    input,
  });
}
const edited = (file) => editHook(JSON.stringify({ tool_input: { file_path: file } }));

describe('after-edit hook', { timeout: 30_000 }, () => {
  it('ignores a file outside the linted source', () => {
    expect(edited('/etc/hosts').status).toBe(0);
    expect(edited(resolve(root, 'CLAUDE.md')).status).toBe(0);
  });

  it('accepts a file that passes', () => {
    expect(edited(resolve(root, 'apps/web/src/app/App.tsx'))).toMatchObject({
      status: 0,
      stderr: '',
    });
  });

  it('returns the rule, file and line of a violation', () => {
    writeFileSync(probe, "export const A = () => <p style={{ width: '1px' }} />;\n");
    const result = edited(probe);
    rmSync(probe);

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('__hook_probe__.tsx');
    expect(result.stderr).toContain('DS-04');
    expect(result.stderr).toContain('DS-01');
  });

  it('fails when it cannot run', () => {
    expect(editHook('not json').status).toBe(2);
  });
});

describe('on-finish hook', () => {
  const failing = { status: 1, output: '$ pnpm check\n$ vitest run\nboom\n' };

  it('lets the agent finish when the check passes', () => {
    expect(stopDecision({ status: 0, output: '', stopHookActive: false })).toEqual({
      exitCode: 0,
    });
  });

  it('blocks the first time and shows the failure', () => {
    const decision = stopDecision({ ...failing, stopHookActive: false });

    expect(decision.exitCode).toBe(2);
    expect(decision.stderr).toContain('vitest run');
    expect(decision.stderr).toContain('boom');
  });

  it('does not block twice, and keeps the failure visible', () => {
    const decision = stopDecision({ ...failing, stopHookActive: true });

    expect(decision.exitCode).toBe(0);
    expect(JSON.parse(decision.stdout).systemMessage).toContain('vitest run');
  });

  it('treats a check that cannot run as a failure', () => {
    const decision = stopDecision({ status: undefined, output: '', stopHookActive: false });

    expect(decision.exitCode).toBe(2);
  });
});

describe('Node wrapper without a supported Node', () => {
  // A stand-in `node` that always fails, so the machine's own Node does not matter.
  const stub = mkdtempSync(join(tmpdir(), 'no-node-'));
  writeFileSync(join(stub, 'node'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
  afterAll(() => rmSync(stub, { recursive: true, force: true }));

  const run = (input) =>
    spawnSync('/bin/bash', ['.claude/hooks/with-node.sh', 'unused.js'], {
      cwd: root,
      encoding: 'utf8',
      env: { PATH: `${stub}:/usr/bin:/bin`, NVM_DIR: '/nonexistent' },
      input,
    });

  it('fails and says which version to install', () => {
    const result = run('{"stop_hook_active": false}');

    expect(result.status).toBe(2);
    expect(result.stderr).toContain('nvm install');
  });

  it('does not block a stop that was already blocked', () => {
    const result = run('{"stop_hook_active": true}');

    expect(result.status).toBe(0);
    expect(JSON.parse(result.stdout).systemMessage).toContain('nvm install');
  });
});
