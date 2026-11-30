// DS-12: a component or token is documented, in the gallery and tested.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseTokens } from '../../apps/web/src/shared/design-system/parseTokens.ts';
import { isMain, report, root } from '../lib/files.js';

const DS = 'apps/web/src/shared/design-system';
const GALLERY = 'apps/web/src/app/gallery';
const TESTS = 'apps/web/test/ui';
const DOCS = 'docs/design-system';

/** The gallery test covers whether each token is shown. */
export function findIncomplete({ components, componentDocs, gallery, tests, tokens, foundations }) {
  const missingParts = components.flatMap((name) =>
    [
      [new RegExp(`^## ${name}$`, 'm').test(componentDocs), `no section in ${DOCS}/components.md`],
      [new RegExp(`<${name}[\\s/>]`).test(gallery), `not used in the gallery (${GALLERY})`],
      [tests.includes(`${name}.test.tsx`), `no test ${TESTS}/${name}.test.tsx`],
    ]
      .filter(([present]) => !present)
      .map(([, problem]) => `DS-12: ${name} has ${problem}`.replace('has not used', 'is not used')),
  );
  const undocumented = tokens
    .filter((name) => !foundations.includes(`\`${name}\``))
    .map((name) => `DS-12: ${name} is not named in ${DOCS}/foundations.md`);
  return [...missingParts, ...undocumented];
}

if (isMain(import.meta.url)) {
  const read = (file) => readFileSync(resolve(root, file), 'utf8');
  const list = (folder) =>
    existsSync(resolve(root, folder)) ? readdirSync(resolve(root, folder)) : [];
  const tsx = (folder) => list(folder).filter((file) => file.endsWith('.tsx'));
  const { primitives, theme } = parseTokens(read(`${DS}/tokens.css`));

  report(
    'DS-12 completeness',
    findIncomplete({
      components: tsx(`${DS}/ui`).map((file) => file.replace('.tsx', '')),
      componentDocs: read(`${DOCS}/components.md`),
      gallery: tsx(GALLERY)
        .map((file) => read(`${GALLERY}/${file}`))
        .join('\n'),
      tests: list(TESTS),
      tokens: [...primitives, ...theme].map((token) => token.name),
      foundations: read(`${DOCS}/foundations.md`),
    }),
  );
}
