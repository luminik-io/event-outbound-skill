import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { minimatch } from 'minimatch';

const require = createRequire(import.meta.url);

const cases = [
  ['touch.ts', '*.{js,ts}', true],
  ['touch.md', '*.{js,ts}', false],
  ['event-2.json', 'event-{1,2}.json', true],
];

for (const [value, pattern, expected] of cases) {
  const actual = minimatch(value, pattern);
  if (actual !== expected) {
    throw new Error(
      `minimatch compatibility check failed for ${value} against ${pattern}: ` +
        `expected ${expected}, received ${actual}`,
    );
  }
}

// eslint 8's cache (flat-cache) deletes its file with rimraf 3 and { glob: false }.
// rimraf 3 runs on the glob 14 override, so check that the delete still works.
const rimraf = require('rimraf');
const dir = mkdtempSync(join(tmpdir(), 'dependency-compat-'));
try {
  const file = join(dir, 'eslintcache');
  writeFileSync(file, '{}');
  rimraf.sync(file, { glob: false });
  if (existsSync(file)) {
    throw new Error('rimraf compatibility check failed: the file was not deleted');
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

process.stdout.write('dependency compatibility checks passed\n');
