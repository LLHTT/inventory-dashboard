import { describe, expect, it } from 'vitest';
import { findRawValues } from '../checks/raw-values.js';

const FILE = 'apps/web/src/app/x.ts';

describe('DS-01 raw values', () => {
  it.each(['#fff', '#11181c', 'rgb(0 0 0)', 'oklch(0.5 0 0)', '13px', '1.5rem', 'fontSize: 2'])(
    'reports %s',
    (value) => {
      expect(findRawValues(FILE, `const x = '${value}';`)).toHaveLength(1);
    },
  );

  it('reports a named colour in CSS', () => {
    expect(findRawValues('apps/web/src/a.css', 'p { color: red; }')).toHaveLength(1);
  });

  it.each(["'var(--primitive-white)'", 'p { color: var( --primitive-white ); }'])(
    'reports a primitive variable as DS-05: %s',
    (text) => {
      expect(findRawValues(FILE, text)).toEqual([expect.stringContaining('DS-05')]);
    },
  );

  it('accepts theme classes, element IDs and CSS variables', () => {
    expect(findRawValues(FILE, "'max-w-xl text-2xl p-6' + '#root'")).toEqual([]);
    expect(findRawValues('apps/web/src/a.css', 'p { color: var(--x); }')).toEqual([]);
  });

  it('allows raw values in the token file and outside the web source', () => {
    const tokens = 'apps/web/src/shared/design-system/tokens.css';
    expect(findRawValues(tokens, '--a: #fff;')).toEqual([]);
    expect(findRawValues('scripts/x.js', "'#fff'")).toEqual([]);
  });
});
