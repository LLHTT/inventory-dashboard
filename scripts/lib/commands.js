// Which commands a violation case may use, and what must pass before any violation.

/** `pnpm test` followed by nothing but test files: no option, directory or shell syntax. */
const NARROWED_TEST = /^pnpm test(?: [\w./-]+\.test\.(?:ts|tsx|js))+$/;
// Browser checks may name test files after the command.
const isBrowser = (command) => /^pnpm test:(e2e|visual)( |$)/.test(command);

export function isAllowed(command, steps) {
  if (steps.includes(command) || isBrowser(command)) return true;
  // A file name starting with "-" would be read as an option.
  const options = command.split(' ').some((part) => part.startsWith('-'));
  return steps.includes('pnpm test') && NARROWED_TEST.test(command) && !options;
}

/** The full check, which covers its steps and their narrowed forms, and each browser run. */
export function baselineCommands(cases) {
  return ['pnpm check', ...new Set(cases.map((item) => item.command).filter(isBrowser))];
}
