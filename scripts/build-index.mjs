import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkMarketplace, types } from './validate.mjs';

function display(item, listing, locale) {
  if (item.copy) {
    const copy = item.defaultLocale === locale ? item.copy : item.translations[locale];
    return { title: copy.title, summary: copy.description };
  }
  const { defaultLocale, translations } = item.localization;
  const copy = defaultLocale === locale ? item : translations[locale];
  return { title: copy.name, summary: listing.descriptions?.[locale] ?? copy.description };
}

export async function buildIndex(root, host) {
  const categories = Object.fromEntries(types.map((type) => [type + 's', []]));
  const counts = await checkMarketplace(root, host, (market, listing, item, contents) => {
    const files = [...contents.keys()].sort().map((name) => {
      const data = contents.get(name);
      return {
        path: [market, item.id, name].join('/'),
        size: data.length,
        sha256: createHash('sha256').update(data).digest('hex'),
      };
    });
    categories[market].push({
      id: item.id,
      version: listing.version ?? item.version,
      author: listing.author,
      license: listing.license,
      source: listing.source,
      tags: listing.tags ?? [],
      copy: {
        en: display(item, listing, 'en'),
        'zh-CN': display(item, listing, 'zh-CN'),
      },
      files,
    });
  });
  const text = JSON.stringify({ schemaVersion: 1, categories }, null, 2) + '\n';
  return { counts, text };
}

export function checkIndex(root, text) {
  const file = join(root, 'index.json');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  assert(
    stat?.isFile() &&
      stat.size === Buffer.byteLength(text) &&
      readFileSync(file).equals(Buffer.from(text)),
    'Missing or stale index.json. Run pnpm build:index.',
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(import.meta.dirname, '..');
  const { text } = await buildIndex(root);
  const file = join(root, 'index.json');
  const stat = lstatSync(file, { throwIfNoEntry: false });
  assert(!stat || stat.isFile(), 'Expected a regular index.json file');
  writeFileSync(file, text);
}
