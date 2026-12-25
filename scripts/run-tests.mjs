// Runs every test against one version of the shop: node scripts/run-tests.mjs 1.0
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const playwright = fileURLToPath(new URL('../node_modules/@playwright/test/cli.js', import.meta.url));

export function runTests(version) {
  const run = spawnSync(process.execPath, [playwright, 'test'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, SHOP_VERSION: version },
  });
  return run.status;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = runTests(process.argv[2] ?? '1.1');
}
