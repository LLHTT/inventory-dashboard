// Architecture rules of docs/frontend-plan.md §6. Each name starts with its check ID.
const FEATURES = '^apps/web/src/features/';
const MOCK = '^packages/mock-api/|^@inventory/mock-api';
const START_MOCKS = '^apps/web/src/app/startMocks\\.ts$';
const TEST_SETUP = '^apps/web/test/setup\\.ts$';

const forbid = (name, from, to) => ({ name, severity: 'error', from, to });

module.exports = {
  forbidden: [
    forbid(
      'C-10-no-cross-feature',
      { path: `${FEATURES}([^/]+)/` },
      { path: FEATURES, pathNot: `${FEATURES}$1/` },
    ),
    forbid(
      'C-11-feature-entry-only',
      { path: '^apps/web/', pathNot: FEATURES },
      { path: `${FEATURES}[^/]+/`, pathNot: `${FEATURES}[^/]+/index\\.ts$` },
    ),
    forbid(
      'C-12-web-no-domain',
      { path: '^apps/web/' },
      { path: '^packages/domain/|^@inventory/domain' },
    ),
    forbid(
      'C-13-no-mock-import',
      { path: '^apps/web/', pathNot: [START_MOCKS, TEST_SETUP] },
      { path: MOCK },
    ),
    forbid(
      'C-13-start-mocks-browser-only',
      { path: START_MOCKS },
      { path: MOCK, pathNot: '^packages/mock-api/src/browser\\.ts$' },
    ),
    forbid(
      'C-13-test-setup-node-only',
      { path: TEST_SETUP },
      { path: MOCK, pathNot: '^packages/mock-api/src/node\\.ts$' },
    ),
    forbid(
      'C-15-domain-folders',
      { path: '^packages/domain/src/(inventory|actions)/' },
      { path: '^packages/domain/', pathNot: '^packages/domain/src/(shared|$1)/' },
    ),
    forbid(
      'C-16-feature-shared-and-contracts-only',
      { path: FEATURES },
      {
        path: '^(apps|packages)/',
        pathNot: '^apps/web/src/(features|shared)/|^packages/contracts/',
      },
    ),
    forbid(
      'C-37-domain-pure',
      { path: '^packages/domain/src/' },
      { pathNot: '^packages/domain/' },
    ),
    // An import the tool cannot follow would escape every rule above.
    forbid('unresolvable-import', {}, { couldNotResolve: true }),
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)dist/' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.d.ts'],
    },
  },
};
