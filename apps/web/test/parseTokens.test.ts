import { describe, expect, it } from 'vitest';
import { parseTokens, primitiveName } from '../src/shared/design-system/parseTokens';
import css from '../src/shared/design-system/tokens.css?raw';

const { primitives, theme } = parseTokens(css);
const find = (name: string) => theme.find((token) => token.name === name);

describe('parseTokens', () => {
  it('reads primitives and theme tokens from tokens.css', () => {
    expect(primitives.map(primitiveName)).toContain('slate-600');
    expect(find('--color-primary')).toEqual({
      name: '--color-primary',
      group: 'color',
      value: 'var(--primitive-slate-600)',
      resolved: '#3c576b',
    });
  });

  it('puts every theme token in a known group', () => {
    expect(theme.filter((token) => token.group === 'other')).toEqual([]);
    expect(find('--font-weight-bold')?.group).toBe('font-weight');
    expect(find('--default-transition-duration')?.group).toBe('transition-duration');
  });

  it('leaves out the reset and the line-height entries', () => {
    expect(theme.map((token) => token.name).filter((name) => /\*|line-height/.test(name))).toEqual(
      [],
    );
  });

  it('keeps colours referencing primitives', () => {
    for (const token of theme.filter((item) => item.group === 'color')) {
      expect(token.value).toMatch(/^var\(--primitive-[\w-]+\)$/);
    }
  });
});
