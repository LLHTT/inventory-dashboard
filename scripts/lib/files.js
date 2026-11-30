import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url));

/** Repository-relative paths of the given files, or of every file git does not ignore. */
export function sourceFiles(args = []) {
  const files = args.length
    ? args.map((file) => relative(root, resolve(file)))
    : execFileSync('git', ['ls-files', '-co', '--exclude-standard'], {
        cwd: root,
        encoding: 'utf8',
      }).split('\n');
  return files.filter((file) => file && existsSync(resolve(root, file)));
}

export function isMain(moduleUrl) {
  return process.argv[1] === fileURLToPath(moduleUrl);
}

/** Prints the findings and sets a failing exit code if there are any. */
export function report(check, findings) {
  for (const finding of findings) console.error(finding);
  if (findings.length) {
    console.error(`${check}: ${findings.length} problem(s)`);
    process.exitCode = 1;
  }
}

/** One `rule: file:line text` finding for each line that matches a pattern. */
export function matchLines(rule, file, text, patterns) {
  return text.split('\n').flatMap((line, index) =>
    patterns.some((pattern) => pattern.test(line))
      ? [`${rule}: ${file}:${index + 1} ${line.trim()}`]
      : [],
  );
}
