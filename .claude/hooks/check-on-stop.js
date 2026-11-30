// Stop: an agent cannot finish while `pnpm check` fails. It blocks once, never in a loop.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { isMain, root } from '../../scripts/lib/files.js';

export function stopDecision({ status, output, stopHookActive }) {
  if (status === 0) return { exitCode: 0 };

  // pnpm prints "$ command" before each step, so the last one is the step that failed.
  const step = [...output.matchAll(/^\$ (.+)$/gm)].at(-1)?.[1] ?? 'pnpm check';
  if (stopHookActive) {
    const systemMessage = `pnpm check still fails at "${step}". The work is not verified.`;
    return { exitCode: 0, stdout: JSON.stringify({ systemMessage }) };
  }
  const tail = output.trimEnd().split('\n').slice(-60).join('\n');
  return { exitCode: 2, stderr: `pnpm check fails at "${step}". Fix it first.\n${tail}` };
}

if (isMain(import.meta.url)) {
  let stopHookActive = false;
  let result;
  try {
    stopHookActive = JSON.parse(readFileSync(0, 'utf8')).stop_hook_active === true;
    // Shorter than the hook timeout, so that a hang is still reported.
    result = spawnSync('pnpm', ['check'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 280_000,
      env: { ...process.env, FORCE_COLOR: '0' },
    });
  } catch (error) {
    result = { error };
  }
  const decision = stopDecision({
    status: result.status,
    output: `${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`,
    stopHookActive,
  });
  if (decision.stdout) console.log(decision.stdout);
  if (decision.stderr) console.error(decision.stderr);
  process.exitCode = decision.exitCode;
}
