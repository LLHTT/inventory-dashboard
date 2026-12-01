// Architecture rules of docs/frontend-plan.md §6 and docs/backend-plan.md §7.
// Each name starts with its check ID.
const FEATURES = '^apps/web/src/features/';
const MOCK = '^packages/mock-api/|^@inventory/mock-api';
const START_MOCKS = '^apps/web/src/app/startMocks\\.ts$';
const TEST_SETUP = '^apps/web/test/setup\\.ts$';

// The backend: modules and their layers (ADR-0007).
const API = '^apps/api/src/';
const MODULES = `${API}modules/`;
const ENTRY = `${MODULES}[^/]+/index\\.ts$`;
const SEED = `${MODULES}seed/`;
const DB = `${API}shared/db/`;
const OWNS_DOMAIN = `${MODULES}(inventory|actions)/`;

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
    forbid(
      'C-47-module-entry-only',
      { path: `${MODULES}([^/]+)/` },
      { path: MODULES, pathNot: [`${MODULES}$1/`, ENTRY] },
    ),
    forbid(
      'C-47-outside-entry-only',
      { path: API, pathNot: MODULES },
      { path: `${MODULES}[^/]+/`, pathNot: ENTRY },
    ),
    forbid(
      'C-48-module-imports-none',
      { path: `${MODULES}(auth|inventory)/` },
      { path: MODULES, pathNot: `${MODULES}$1/` },
    ),
    forbid(
      'C-48-actions-direction',
      { path: `${MODULES}actions/` },
      { path: MODULES, pathNot: `${MODULES}(actions|inventory|auth)/` },
    ),
    forbid(
      'C-48-seed-direction',
      { path: SEED },
      { path: MODULES, pathNot: `${MODULES}(seed|inventory|auth)/` },
    ),
    forbid('C-48-shared-is-inner', { path: `${API}shared/` }, { path: `${API}(modules|app|cli)/` }),
    forbid('C-48-module-below-app', { path: MODULES }, { path: `${API}(app|cli)/` }),
    forbid(
      'C-49-application-inward',
      { path: `${MODULES}[^/]+/application/` },
      { path: `${MODULES}[^/]+/(infrastructure|http)/` },
    ),
    forbid(
      'C-49-infrastructure-inward',
      { path: `${MODULES}[^/]+/infrastructure/` },
      { path: `${MODULES}[^/]+/http/` },
    ),
    forbid(
      'C-50-database-library',
      { path: API, pathNot: [DB, `${MODULES}[^/]+/infrastructure/`, SEED] },
      { path: 'node_modules/(@types/)?(pg|drizzle-orm|drizzle-kit)/' },
    ),
    forbid(
      'C-50-database-layer',
      { path: MODULES, pathNot: [`${MODULES}[^/]+/infrastructure/`, SEED] },
      { path: DB },
    ),
    // One schema file for each owner, named after the module.
    forbid(
      'C-51-own-tables',
      { path: `${MODULES}([^/]+)/`, pathNot: SEED },
      { path: `${DB}schema/`, pathNot: `${DB}schema/$1\\.ts$` },
    ),
    forbid(
      'C-52-seed-is-cli-only',
      { path: API, pathNot: [`${API}cli/`, SEED] },
      { path: SEED },
    ),
    forbid('C-53-web-no-api', { path: '^apps/web/' }, { path: '^apps/api/' }),
    forbid(
      'C-54-domain-own-folder',
      { path: OWNS_DOMAIN },
      { path: '^packages/domain/', pathNot: '^packages/domain/src/(shared|$1)/' },
    ),
    forbid(
      'C-54-domain-shared-only',
      { path: API, pathNot: OWNS_DOMAIN },
      { path: '^packages/domain/', pathNot: '^packages/domain/src/shared/' },
    ),
    // An import the tool cannot follow would escape every rule above.
    forbid('unresolvable-import', {}, { couldNotResolve: true }),
  ],
  options: {
    tsPreCompilationDeps: true,
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)dist(-check|-mock)?/' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'default', 'types'],
      extensions: ['.ts', '.tsx', '.js', '.d.ts'],
    },
  },
};
