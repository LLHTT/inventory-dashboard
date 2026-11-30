import { describe, expect, it } from 'vitest';
import { findIncomplete } from '../checks/ds-complete.js';

const complete = {
  components: ['Button'],
  componentDocs: '# Components\n\n## Button\n',
  gallery: '<Button>Save</Button>',
  tests: ['Button.test.tsx'],
  tokens: ['--color-primary'],
  foundations: '| `--color-primary` | Button |',
};

describe('DS-12 completeness', () => {
  it('accepts a documented, shown and tested system', () => {
    expect(findIncomplete(complete)).toEqual([]);
  });

  it.each([
    [{ componentDocs: '## ButtonGroup\n' }, 'Button has no section'],
    [{ gallery: '<ButtonGroup />' }, 'Button is not used in the gallery'],
    [{ tests: [] }, 'Button has no test'],
    [{ foundations: '`--color-primary-foreground`' }, '--color-primary is not named'],
  ])('reports %o', (change, problem) => {
    const findings = findIncomplete({ ...complete, ...change });

    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain(`DS-12: ${problem}`);
  });
});
