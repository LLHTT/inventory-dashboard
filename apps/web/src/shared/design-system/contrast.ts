// The documented colour pairs (DS-10). Names are theme colours without `--color-`.
// A test checks every pair and that no colour is missing from this file.

export interface ContrastPair {
  foreground: string;
  background: string;
  /** 4.5 for text; 3 for focus indicators, control edges and other non-text uses. */
  minimum: 4.5 | 3;
  use: string;
}

export interface UseRestriction {
  token: string;
  reason: string;
}

function pairs(
  foregrounds: string[],
  backgrounds: string[],
  minimum: ContrastPair['minimum'],
  use: string,
): ContrastPair[] {
  return foregrounds.flatMap((foreground) =>
    backgrounds.map((background) => ({ foreground, background, minimum, use })),
  );
}

const LIGHT = ['surface', 'background'];

export const CONTRAST_PAIRS: ContrastPair[] = [
  ...pairs(['foreground', 'link', 'danger', 'success', 'warning'], LIGHT, 4.5, 'text'),
  ...pairs(['muted-foreground'], ['surface'], 4.5, 'secondary text'),
  ...pairs(['primary-foreground'], ['primary'], 4.5, 'primary button text'),
  ...pairs(['aging-foreground'], ['aging'], 4.5, 'aging badge text'),
  ...pairs(['inverse-foreground', 'accent'], ['inverse'], 4.5, 'text on the dark surface'),
  ...pairs(['ring'], [...LIGHT, 'inverse'], 3, 'focus indicator'),
  ...pairs(['border-strong'], [...LIGHT, 'inverse'], 3, 'control edge'),
  ...pairs(['primary'], LIGHT, 3, 'control against the page'),
];

export const USE_RESTRICTIONS: UseRestriction[] = [
  { token: 'border', reason: 'Decorative only, so it has no required ratio.' },
  { token: 'muted-foreground', reason: 'On surface only: it fails on tinted backgrounds.' },
  { token: 'accent', reason: 'On the dark surface only: it fails on light ones.' },
];
