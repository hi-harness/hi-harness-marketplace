import assert from 'node:assert/strict';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import Ajv from 'ajv';
import semver from 'semver';
import { zipSync } from 'fflate';

const ajv = new Ajv({ strict: true, ownProperties: true, allErrors: true });
const utf8 = new TextDecoder('utf-8', { fatal: true });
export const types = ['idea', 'plugin', 'pet', 'theme'];
for (const name of ['common', 'listing', ...types]) {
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

function manifest(read, type) {
  const file = type + '.json';
  const data = read(file, 64 * 1024);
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

function checkIdea(dir, idea, read) {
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
    const text = utf8.decode(read('prompts/' + locale + '.md', 256 * 1024)).trim();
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

function checkTheme(dir, item, read) {
  assert.notEqual(item.id, 'official-default', 'Reserved theme id');
  const names = [
    ...new Set([item.preview, item.decorations?.chatBottomRight.image].filter(Boolean)),
  ].sort();
  const limit = 16 * 1024 * 1024;
  const archive = { 'theme.json': read('theme.json', 64 * 1024) };
  if (names.length) {
    assert.equal(
      new Set(names.map((name) => name.toLowerCase())).size,
      names.length,
      'Asset case collision',
    );
    assert.deepEqual(
      files(join(dir, 'assets')),
      names.map((name) => basename(name)),
      'Assets do not match theme.json',
    );
    let remaining = limit - archive['theme.json'].length;
    for (const name of names) {
      const image = read(name, remaining);
      assert(
        image.length >= 33 &&
          image.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
          image.toString('ascii', 12, 16) === 'IHDR',
        'Invalid PNG: ' + name,
      );
      const width = image.readUInt32BE(16);
      const height = image.readUInt32BE(20);
      assert(
        width && height && Math.max(width, height) <= 8192 && width * height <= 16777216,
        'Invalid theme dimensions: ' + name,
      );
      remaining -= image.length;
      archive[name] = image;
    }
  }
  const zip = zipSync(archive);
  assert(zip.length <= limit, 'Theme ZIP exceeds 16 MiB');
  return zip;
}

function checkPet(dir, pet, read) {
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
  const archive = { 'pet.json': read('pet.json', 64 * 1024) };
  let remaining = limit;
  for (const name of names) {
    const asset = read(name, remaining);
    remaining -= asset.length;
    archive[name] = asset;
  }
  const zip = zipSync(archive);
  assert(zip.length <= limit, 'Pet ZIP exceeds 20 MiB');
  return zip;
}

export async function checkMarketplace(root, host, visit) {
  const totals = {};
  const packageNames = new Set();
  const pluginIds = new Set();
  for (const type of types) {
    const market = type + 's';
    const base = join(root, market);
    totals[market] = 0;
    for (const id of files(base)) {
      if (id === 'README.md' && lstatSync(join(base, id)).isFile()) continue;
      const dir = join(base, id);
      try {
        const actual = files(dir);
        // Index the exact bytes that passed validation, including prompts and artwork.
        const contents = new Map();
        function read(name, limit) {
          if (!contents.has(name)) contents.set(name, bytes(join(dir, name), limit));
          return contents.get(name);
        }
        const listing = manifest(read, 'listing');
        const item = manifest(read, type);
        assert.equal(item.id, id, 'Directory and manifest id differ');
        assert.equal(
          listing.version !== undefined,
          type === 'idea',
          'Set listing.version for ideas only',
        );
        assert(semver.valid(listing.version ?? item.version), 'Invalid version');
        assert.equal(
          listing.descriptions !== undefined,
          type === 'theme',
          'Set listing.descriptions for themes only',
        );
        if (listing.source) {
          const url = new URL(listing.source);
          assert(!url.username && !url.password, 'Credentials in source');
        }
        const expected = ['listing.json', type + '.json'];
        if (type === 'idea' && !item.action) expected.push('prompts');
        if (type === 'pet') expected.push('assets');
        if (type === 'theme' && (item.preview || item.decorations)) expected.push('assets');
        assert.deepEqual(
          actual,
          expected.sort(),
          'Unexpected or missing files. Expected ' +
            expected.join(', ') +
            ', found ' +
            actual.join(', '),
        );
        if (type !== 'idea') otherCopy(item.localization);
        if (type === 'plugin' || type === 'pet') {
          assert(!pluginIds.has(id), 'Plugin and pet share an id');
          pluginIds.add(id);
        }
        if (type === 'idea') {
          checkIdea(dir, item, read);
          host?.idea(item);
        } else if (type === 'plugin') {
          assert(listing.source, 'Plugin source is required');
          assert(!packageNames.has(item.packageName), 'Duplicate npm package');
          packageNames.add(item.packageName);
          if (item.runtimeApi)
            assert(semver.validRange(item.runtimeApi), 'Invalid runtimeApi range');
          host?.plugin(item);
        } else if (type === 'pet') {
          const archive = checkPet(dir, item.pet, read);
          await host?.pet(item, archive);
        } else if (type === 'theme') {
          const archive = checkTheme(dir, item, read);
          await host?.theme(item, archive);
        }
        visit?.(market, listing, item, contents);
        totals[market]++;
      } catch (error) {
        throw new Error(market + '/' + id + ': ' + error.message, { cause: error });
      }
    }
  }
  return totals;
}
