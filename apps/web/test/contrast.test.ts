import { describe, expect, it } from 'vitest';
import { CONTRAST_PAIRS, USE_RESTRICTIONS } from '../src/shared/design-system/contrast';
import { parseTokens } from '../src/shared/design-system/parseTokens';
import css from '../src/shared/design-system/tokens.css?raw';

const colours = new Map(
  parseTokens(css)
    .theme.filter((token) => token.group === 'color')
    .map((token) => [token.name.replace('--color-', ''), token.resolved]),
);

/** Relative luminance, WCAG 2.2. */
function luminance(name: string): number {
  const value = colours.get(name);
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(value ?? '');
  if (!hex) throw new Error(`${name}: not a six-digit hex colour (${value})`);
  const [r = 0, g = 0, b = 0] = hex.slice(1).map((part) => {
    const channel = parseInt(part, 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(first: string, second: string): number {
  const [dark = 0, light = 0] = [luminance(first), luminance(second)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

describe('DS-10 contrast', () => {
  it.each(CONTRAST_PAIRS)(
    '$foreground on $background reaches $minimum:1',
    ({ foreground, background, minimum }) => {
      const actual = ratio(foreground, background);
      expect(
        actual,
        `DS-10: ${foreground} on ${background} is ${actual.toFixed(2)}:1, below ${minimum}:1`,
      ).toBeGreaterThanOrEqual(minimum);
    },
  );

  it('documents a pair or a restriction for every colour', () => {
    const documented = new Set([
      ...CONTRAST_PAIRS.flatMap((pair) => [pair.foreground, pair.background]),
      ...USE_RESTRICTIONS.map((restriction) => restriction.token),
    ]);
    const missing = [...colours.keys()].filter((name) => !documented.has(name));

    expect(missing, `DS-10: no contrast pair or restriction for ${missing}`).toEqual([]);
  });
});
