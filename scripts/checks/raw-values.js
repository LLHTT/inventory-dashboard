// DS-01: raw colour, size and font values appear only in tokens.css.
// DS-05: primitive variables are used only there.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isMain, matchLines, report, root, sourceFiles } from '../lib/files.js';

const TOKENS = 'apps/web/src/shared/design-system/tokens.css';
const IN_SCOPE = /^apps\/web\/(index\.html|src\/.+\.(ts|tsx|css|html))$/;

const PATTERNS = [
  /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b/i,
  /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/i,
  /(?<![\w-])\d*\.?\d+(?:px|rem|em|pt)\b/,
  /\bfont-(?:family|size)\s*:|\bfont(?:Family|Size)\b|(?<![\w-])font\s*:/,
];
// Named colours are only recognisable in a CSS declaration.
const CSS_PATTERNS = [
  /(?:^|[\s;{-])(?:color|background)\s*:\s*(?!var\(|inherit|transparent|currentcolor|none)[a-z]+/i,
];

const PRIMITIVE_PATTERNS = [/var\(\s*--primitive-/];

export function findRawValues(file, text) {
  if (!IN_SCOPE.test(file) || file === TOKENS) return [];
  const patterns = file.endsWith('.css') ? [...PATTERNS, ...CSS_PATTERNS] : PATTERNS;
  return [
    ...matchLines('DS-01', file, text, patterns),
    ...matchLines('DS-05', file, text, PRIMITIVE_PATTERNS),
  ];
}

if (isMain(import.meta.url)) {
  report(
    'DS-01 and DS-05 values',
    sourceFiles(process.argv.slice(2)).flatMap((file) =>
      findRawValues(file, readFileSync(resolve(root, file), 'utf8')),
    ),
  );
}
