import { describe, expect, it } from 'vitest';
import { findMock } from '../checks/production-build.js';

describe('the production build', () => {
  it('accepts files without the mock', () => {
    const files = [
      { path: 'index.html', text: '<div id="root"></div>' },
      { path: 'assets/index.js', text: 'fetch("/api/auth/me")' },
    ];

    expect(findMock(files)).toEqual([]);
  });

  it('rejects the service worker file', () => {
    expect(findMock([{ path: 'mockServiceWorker.js', text: '' }])).toEqual([
      'C-57: mockServiceWorker.js: the mock’s service worker is in the production build',
    ]);
  });

  it.each([
    'window.inventoryMock={reset(){}}',
    'const prefix=`inventory-mock:`',
    'register("/mockServiceWorker.js")',
    'const vin="SYNTHDUPLICATE001"',
    'user.passwordDigest===digest',
  ])('rejects mock code: %s', (text) => {
    const findings = findMock([{ path: 'assets/a.js', text }]);

    expect(findings).toHaveLength(1);
    expect(findings[0]).toContain('C-57: assets/a.js:');
  });

  it('refuses a build that holds nothing, which would prove nothing', () => {
    expect(findMock([])).toEqual(['C-57: the production build holds no file']);
  });
});
