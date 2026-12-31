import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const astroBin = join(root, 'node_modules', 'astro', 'bin', 'astro.mjs');

const result = spawnSync(process.execPath, [astroBin, 'build'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, PROTOTYPE_DEMO: '1' },
});

process.exit(result.status ?? 1);
