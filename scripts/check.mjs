import { resolve } from 'node:path';
import { checkMarketplace } from './validate.mjs';
import { loadHost } from './host.mjs';

const root = resolve(import.meta.dirname, '..');
try {
  const hostRoot = resolve(process.env.HI_HARNESS_DIR || resolve(root, '../hi-harness'));
  const host = process.argv.includes('--host') ? await loadHost(hostRoot) : undefined;
  const counts = await checkMarketplace(root, host);
  console.log(host ? 'Marketplace + host checks passed' : 'Marketplace checks passed', counts);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
