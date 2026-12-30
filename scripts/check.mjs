import { resolve } from 'node:path';
import { buildIndex, checkIndex } from './build-index.mjs';
import { loadHost } from './host.mjs';

const root = resolve(import.meta.dirname, '..');
try {
  const hostRoot = resolve(process.env.HI_HARNESS_DIR || resolve(root, '../hi-harness'));
  const host = process.argv.includes('--host') ? await loadHost(hostRoot) : undefined;
  const { counts, text } = await buildIndex(root, host);
  checkIndex(root, text);
  console.log(host ? 'Marketplace + host checks passed' : 'Marketplace checks passed', counts);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
