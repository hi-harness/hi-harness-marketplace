import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import Ajv from 'ajv';
import semver from 'semver';
import { zipSync } from 'fflate';

const ajv = new Ajv({ strict: true, ownProperties: true, allErrors: true });
const utf8 = new TextDecoder('utf-8', { fatal: true });
for (const name of ['common', 'listing', 'idea', 'plugin', 'pet']) {
  const file = new URL('../schemas/' + name + '.schema.json', import.meta.url);
  ajv.compile(JSON.parse(utf8.decode(readFileSync(file))));
}

function files(dir) {
  assert(lstatSync(dir).isDirectory(), dir + ' must be a directory, not a link');
  return readdirSync(dir, { withFileTypes: true })
    .map((entry) => {
      assert(
        entry.isDirectory() || entry.isFile(),
        'Unexpected link or special file: ' + entry.name,
      );
      return entry.name;
    })
    .sort();
}

function bytes(path, limit) {
  const stat = lstatSync(path);
  assert(stat.isFile() && stat.size > 0 && stat.size <= limit, 'Invalid file or size: ' + path);
  return readFileSync(path);
}

function manifest(dir, type) {
  const file = type + '.json';
  const data = bytes(join(dir, file), 64 * 1024);
  const value = JSON.parse(utf8.decode(data));
  const validate = ajv.getSchema(type + '.schema.json');
  if (!validate(value)) throw new Error(ajv.errorsText(validate.errors, { dataVar: file }));
  return value;
}

function otherCopy({ defaultLocale, translations }) {
  const other = defaultLocale === 'en' ? 'zh-CN' : 'en';
  assert(translations[other], 'Missing translation for ' + other);
  return translations[other];
}

function checkIdea(dir, idea) {
  const translated = otherCopy(idea);
  const base = idea.copy;
  assert.deepEqual(
    Object.keys(translated).sort(),
    Object.keys(base).sort(),
    'Copy fields differ between locales',
  );
  assert.equal(
    translated.includes?.length,
    base.includes?.length,
    'Translated includes count differs',
  );
  for (const key of ['title', 'description', 'starterTitle']) {
    assert.equal(
      base[key]?.includes('{agent}'),
      translated[key]?.includes('{agent}'),
      'Mismatched {agent} in ' + key,
    );
  }
  if (idea.placements.includes('starters'))
    assert(base.starterTitle, 'starters needs starterTitle');
  if (idea.action) return;
  const expected =
    {
      goal: ['title', 'description'],
      'github-pr-review': [
        'repository',
        'timezoneInstruction',
        'schedule',
        'reviewLanguage',
        'notificationLanguage',
      ],
    }[idea.form] ?? [];
  const folder = join(dir, 'prompts');
  assert.deepEqual(files(folder), ['en.md', 'zh-CN.md']);
  for (const locale of ['zh-CN', 'en']) {
    const text = utf8.decode(bytes(join(folder, locale + '.md'), 256 * 1024)).trim();
    assert(text && text.length <= 64000, locale + ' prompt length must be 1–64000');
    const variables = new Set();
    const rest = text.replace(/\{\{([a-zA-Z][a-zA-Z0-9_]*)\}\}/g, (_, name) => {
      variables.add(name);
      return '';
    });
    assert(!rest.includes('{{') && !rest.includes('}}'), 'Malformed variable in ' + locale);
    assert.deepEqual(variables, new Set(expected), 'Incorrect prompt variables in ' + locale);
  }
}

function checkPet(dir, pet) {
  const legacy = pet.schemaVersion === 1;
  if (legacy) assert(!pet.sheets && pet.atlas.endsWith('.png'), 'V1 needs one PNG atlas');
  else assert(pet.sheets, 'V2 requires sheets');
  const grids = new Map();
  for (const { atlas, columns, rows } of [pet, ...(pet.sheets ?? [])]) {
    assert(!grids.has(atlas) && columns * rows <= 256, 'Duplicate or oversized grid: ' + atlas);
    assert(!atlas.endsWith('.gif') || rows === 1, 'GIF sheets must have one row');
    grids.set(atlas, columns * rows);
  }
  const mainFrames = [pet.posterFrame, ...(pet.lookDirections ?? [])];
  if (typeof pet.lookForward === 'number') mainFrames.push(pet.lookForward);
  assert(
    mainFrames.every((n) => n < grids.get(pet.atlas)),
    'Invalid main sheet index',
  );
  for (const [action, clip] of Object.entries(pet.clips)) {
    if (legacy)
      assert(!clip.atlas && !clip.variants && clip.selection === undefined, 'V2 fields on V1 clip');
    if (typeof clip.selection === 'number')
      assert(clip.selection <= (clip.variants?.length ?? 0), 'Invalid selection');
    for (const sequence of [clip, ...(clip.variants ?? [])]) {
      const count = grids.get(sequence.atlas ?? pet.atlas);
      const { frames, durationsMs } = sequence;
      assert(count && frames.every((n) => n < count), 'Invalid sheet or frame in ' + action);
      assert(
        frames.length === durationsMs.length && durationsMs.reduce((a, b) => a + b) <= 5000,
        'Invalid timing in ' + action,
      );
    }
  }
  if (typeof pet.lookForward === 'string') {
    assert(!grids.has(pet.lookForward), 'lookForward must be a separate file');
    grids.set(pet.lookForward, 1);
  }
  const cells = [...grids.values()].reduce((a, b) => a + b);
  assert(cells * pet.frameWidth * pet.frameHeight <= 16000000, 'Pet pixel budget exceeded');
  const names = [...grids.keys()].sort();
  assert.equal(
    new Set(names.map((n) => n.toLowerCase())).size,
    names.length,
    'Asset case collision',
  );
  assert.deepEqual(
    files(join(dir, 'assets')),
    names.map((n) => basename(n)),
    'Assets do not match pet.json',
  );

  const limit = 20 * 1024 * 1024;
  const archive = { 'pet.json': bytes(join(dir, 'pet.json'), 64 * 1024) };
  let remaining = limit;
  for (const name of names) {
    const asset = bytes(join(dir, name), remaining);
    remaining -= asset.length;
    archive[name] = asset;
  }
  const zip = zipSync(archive);
  assert(zip.length <= limit, 'Pet ZIP exceeds 20 MiB');
  return zip;
}

export async function checkMarketplace(root, host) {
  const totals = {};
  const packageNames = new Set();
  const pluginIds = new Set();
  for (const type of ['idea', 'plugin', 'pet']) {
    const market = type + 's';
    const base = join(root, market);
    totals[market] = 0;
    for (const id of files(base)) {
      if (id === 'README.md' && lstatSync(join(base, id)).isFile()) continue;
      const dir = join(base, id);
      try {
        const actual = files(dir);
        const listing = manifest(dir, 'listing');
        const item = manifest(dir, type);
        assert.equal(item.id, id, 'Directory and manifest id differ');
        assert.equal(
          listing.version !== undefined,
          type === 'idea',
          'Set listing.version for ideas only',
        );
        assert(semver.valid(listing.version ?? item.version), 'Invalid version');
        if (listing.source) {
          const url = new URL(listing.source);
          assert(!url.username && !url.password, 'Credentials in source');
        }
        const expected = ['listing.json', type + '.json'];
        if (type === 'idea' && !item.action) expected.push('prompts');
        if (type === 'pet') expected.push('assets');
        assert.deepEqual(
          actual,
          expected.sort(),
          'Unexpected or missing files. Expected ' +
            expected.join(', ') +
            ', found ' +
            actual.join(', '),
        );
        if (type !== 'idea') {
          otherCopy(item.localization);
          assert(!pluginIds.has(id), 'Plugin and pet share an id');
          pluginIds.add(id);
        }
        if (type === 'idea') {
          checkIdea(dir, item);
          host?.idea(item);
        } else if (type === 'plugin') {
          assert(listing.source, 'Plugin source is required');
          assert(!packageNames.has(item.packageName), 'Duplicate npm package');
          packageNames.add(item.packageName);
          if (item.runtimeApi)
            assert(semver.validRange(item.runtimeApi), 'Invalid runtimeApi range');
          host?.plugin(item);
        } else {
          const archive = checkPet(dir, item.pet);
          await host?.pet(item, archive);
        }
        totals[market]++;
      } catch (error) {
        throw new Error(market + '/' + id + ': ' + error.message, { cause: error });
      }
    }
  }
  return totals;
}
