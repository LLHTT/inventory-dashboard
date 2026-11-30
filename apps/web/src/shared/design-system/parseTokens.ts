// Reads the tokens from the source of tokens.css, so no value is copied.
// Used by the gallery, tests, lint and checks. Node imports this file directly,
// so keep its TypeScript erasable.

const GROUPS = [
  'color',
  'background-image',
  'font-weight',
  'font',
  'text',
  'spacing',
  'radius',
  'breakpoint',
  'shadow',
  'transition-duration',
  'container',
] as const;

export type TokenGroup = (typeof GROUPS)[number] | 'primitive' | 'other';

export interface Token {
  /** The CSS variable name, such as `--color-primary`. */
  name: string;
  group: TokenGroup;
  /** The value as declared. */
  value: string;
  /** The value with every `var()` reference replaced. */
  resolved: string;
}

const PRIMITIVE = '--primitive-';

function declarations(css: string): [name: string, value: string][] {
  return [...css.matchAll(/(--[\w-]+)\s*:\s*([^;{}]+);/g)].map((match) => [
    match[1] ?? '',
    (match[2] ?? '').trim(),
  ]);
}

function groupOf(name: string): TokenGroup {
  const bare = name.replace(/^--(default-)?/, '');
  return GROUPS.find((group) => bare === group || bare.startsWith(`${group}-`)) ?? 'other';
}

export function parseTokens(source: string): { primitives: Token[]; theme: Token[] } {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const themeBlock = /@theme[^{]*\{([^}]*)\}/.exec(css)?.[1] ?? '';
  const primitives = declarations(css).filter(([name]) => name.startsWith(PRIMITIVE));
  // A `--text-sm--line-height` entry belongs to its text token.
  const theme = declarations(themeBlock).filter(([name]) => !name.slice(2).includes('--'));
  const values = new Map([...primitives, ...theme]);

  const resolve = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (reference, name: string) => {
      const target = values.get(name);
      return target === undefined ? reference : resolve(target);
    });
  const token = (group: TokenGroup, name: string, value: string): Token => ({
    name,
    group,
    value,
    resolved: resolve(value),
  });

  return {
    primitives: primitives.map(([name, value]) => token('primitive', name, value)),
    theme: theme.map(([name, value]) => token(groupOf(name), name, value)),
  };
}

/** `--primitive-slate-600` → `slate-600`. */
export function primitiveName(token: Token): string {
  return token.name.slice(PRIMITIVE.length);
}
