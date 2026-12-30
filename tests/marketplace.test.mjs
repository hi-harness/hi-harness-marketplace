import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { checkMarketplace } from '../scripts/validate.mjs';
import { buildIndex, checkIndex } from '../scripts/build-index.mjs';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'marketplace-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of ['ideas', 'plugins', 'pets', 'themes']) mkdirSync(join(root, name));
  const put = (file, data) =>
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  function entry(type, manifest, extra = {}) {
    const dir = join(root, type + 's', manifest.id);
    mkdirSync(dir, { recursive: true });
    put(join(dir, 'listing.json'), { author: 'test', license: 'test', ...extra });
    put(join(dir, type + '.json'), manifest);
    return dir;
  }
  return { root, entry, put, check: (host) => checkMarketplace(root, host) };
}

const labels = { name: 'x', description: 'x' };
const display = {
  ...labels,
  version: '1.0.0',
  localization: { defaultLocale: 'en', translations: { 'zh-CN': labels } },
};

test('an empty market is valid, stray files and misplaced identifiers fail', async (t) => {
  const { check, entry, put } = sandbox(t);
  assert.deepEqual(await check(), { ideas: 0, plugins: 0, pets: 0, themes: 0 });
  const dir = entry(
    'plugin',
    { ...display, id: 'x', packageName: 'x', kind: 'extension', permissions: [] },
    { source: 'https://example.org' },
  );
  put(join(dir, 'index.js'), 'throw new Error()');
  await assert.rejects(check(), /Unexpected or missing files/);
  put(join(dir, 'plugin.json'), {
    ...display,
    id: 'y',
    packageName: 'x',
    kind: 'extension',
    permissions: [],
  });
  await assert.rejects(check(), /manifest id/);
});

test('navigation has no prompts, a draft needs both locales and the exact form variables', async (t) => {
  const { check, entry, put } = sandbox(t);
  const copy = { title: 'x', description: 'x' };
  const data = {
    id: 'x',
    placements: ['ideas'],
    icon: 'ideas',
    order: 1,
    defaultLocale: 'en',
    copy,
    translations: { 'zh-CN': copy },
  };
  const dir = entry(
    'idea',
    { ...data, action: { kind: 'navigate', target: 'connections' } },
    { version: '1.0.0' },
  );
  assert.equal((await check()).ideas, 1);
  const prompts = join(dir, 'prompts');
  mkdirSync(prompts);
  await assert.rejects(check(), /Unexpected or missing files/);
  put(join(dir, 'idea.json'), { ...data, form: 'goal' });
  put(join(prompts, 'zh-CN.md'), '{{title}} {{description}}');
  await assert.rejects(check(), /en.md/);
  put(join(prompts, 'en.md'), '{{title}} {{extra}}');
  await assert.rejects(check(), /variables/);
  put(join(prompts, 'en.md'), '{{description}} {{title}}');
  assert.equal((await check()).ideas, 1);
  put(join(dir, 'idea.json'), { ...data, activationId: 'x' });
  await assert.rejects(check(), /additional properties/);
});

test('npm release identity, scoped permissions and compatibility range', async (t) => {
  const { check, entry } = sandbox(t);
  const metadata = { source: 'https://example.org' };
  const item = {
    ...display,
    id: 'x',
    kind: 'channel',
    packageName: '@test/x',
    permissions: ['channel:register'],
  };
  for (const patch of [
    { version: 'latest' },
    { packageName: 'file:./x' },
    { runtimeApi: '?' },
    { permissions: [] },
    { permissions: ['channel:register', 'tools:register'] },
    { kind: 'extension' },
    { kind: 'extension', permissions: ['storage:intercept:plugin_registry_v1'] },
  ]) {
    entry('plugin', { ...item, ...patch }, metadata);
    await assert.rejects(check(), /plugins\/x/);
  }
  entry('plugin', item, metadata);
  assert.equal((await check()).plugins, 1);
  entry('plugin', { ...item, id: 'y' }, metadata);
  await assert.rejects(check(), /Duplicate npm/);
});

test('pet ZIP contains only declared files, with valid timing and frame references', async (t) => {
  const { check, entry, put } = sandbox(t);
  const actions = [
    'idle',
    'working',
    'waiting',
    'failed',
    'review',
    'greet',
    'dragLeft',
    'dragRight',
  ];
  const clips = Object.fromEntries(
    actions.map((key) => [key, { frames: [0], durationsMs: [100] }]),
  );
  const pet = {
    schemaVersion: 2,
    renderer: 'sprite-sheet',
    atlas: 'assets/x.svg',
    columns: 1,
    rows: 1,
    frameWidth: 1,
    frameHeight: 1,
    posterFrame: 0,
    sheets: [],
    clips,
  };
  const item = {
    ...display,
    id: 'x',
    contractVersion: 1,
    kind: 'pet',
    implementation: 'implemented',
    pet,
  };
  const dir = entry('pet', item);
  mkdirSync(join(dir, 'assets'));
  await assert.rejects(check(), /Assets do not match/);
  put(
    join(dir, 'assets', 'x.svg'),
    '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
  );
  const counts = await check({
    pet(_, zip) {
      assert.deepEqual(Object.keys(unzipSync(zip)).sort(), ['assets/x.svg', 'pet.json']);
    },
  });
  assert.equal(counts.pets, 1);
  for (const patch of [
    { frames: [1] },
    { durationsMs: [100, 200] },
    { atlas: 'assets/y.png' },
    { selection: 1 },
  ]) {
    pet.clips.idle = { frames: [0], durationsMs: [100], ...patch };
    entry('pet', item);
    await assert.rejects(check(), /Invalid/);
  }
  pet.atlas = '../x.svg';
  entry('pet', item);
  await assert.rejects(check(), /pattern/);
});

const theme = {
  id: 'sky',
  kind: 'theme',
  contractVersion: 1,
  version: '1.0.0',
  name: 'Sky',
  localization: { defaultLocale: 'en', translations: { 'zh-CN': { name: '晴空' } } },
  light: { colors: { accent: '#467ABC' } },
  dark: { colors: { accent: '#abcdef' } },
};
const descriptions = { en: 'Blue accents', 'zh-CN': '蓝色点缀' };

test('themes require localized names, summaries and two valid palettes', async (t) => {
  const { entry, check } = sandbox(t);
  entry('theme', theme);
  await assert.rejects(check(), /listing.descriptions/);
  entry('theme', theme, { descriptions, version: theme.version });
  await assert.rejects(check(), /listing.version/);
  for (const patch of [
    { dark: undefined },
    { light: { colors: { accent: 'blue' } } },
    { localization: { ...theme.localization, defaultLocale: 'zh-CN' } },
    { preview: '../image.png' },
    { decorations: { chatBottomRight: { image: 'assets/sky.png', opacity: 2 } } },
  ]) {
    entry('theme', { ...theme, ...patch }, { descriptions });
    await assert.rejects(check(), /themes\/sky/);
  }
  entry('theme', theme, { descriptions });
  assert.equal((await check()).themes, 1);
});

test('a theme archive includes each declared image once and excludes its listing', async (t) => {
  const { entry, check, put } = sandbox(t);
  const preview = 'assets/sky.png';
  const decorations = { chatBottomRight: { image: preview } };
  const dir = entry('theme', { ...theme, preview, decorations }, { descriptions });
  await assert.rejects(check(), /missing files/);
  mkdirSync(join(dir, 'assets'));
  await assert.rejects(check(), /Assets do not match/);
  put(join(dir, preview), 'not a PNG');
  await assert.rejects(check(), /Invalid PNG/);
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  writeFileSync(join(dir, preview), png);
  let names;
  await check({
    theme: (_, zip) => {
      names = Object.keys(unzipSync(zip)).sort();
    },
  });
  assert.deepEqual(names, [preview, 'theme.json']);
  put(join(dir, 'assets', 'unused.png'), 'extra');
  await assert.rejects(check(), /Assets do not match/);
});

test('the index records sorted releases and detects missing or stale content', async (t) => {
  const { root, entry, put } = sandbox(t);
  const copy = { title: 'A title', description: 'A summary' };
  const draft = entry(
    'idea',
    {
      id: 'draft',
      placements: ['ideas'],
      order: 1,
      icon: 'file',
      defaultLocale: 'en',
      copy,
      translations: { 'zh-CN': copy },
    },
    { version: '1.0.0' },
  );
  mkdirSync(join(draft, 'prompts'));
  put(join(draft, 'prompts/en.md'), 'First');
  put(join(draft, 'prompts/zh-CN.md'), '第一');
  entry('theme', theme, { descriptions });
  entry('theme', { ...theme, id: 'air' }, { descriptions });
  entry(
    'plugin',
    {
      ...display,
      id: 'tool',
      packageName: '@test/tool',
      kind: 'extension',
      permissions: [],
    },
    { source: 'https://example.org' },
  );
  const { text } = await buildIndex(root);
  assert.equal((await buildIndex(root)).text, text);
  const { schemaVersion, categories } = JSON.parse(text);
  assert.equal(schemaVersion, 1);
  assert.deepEqual(categories.pets, []);
  assert.equal(categories.plugins[0].version, display.version);
  assert.deepEqual(
    categories.themes.map((item) => item.id),
    ['air', 'sky'],
  );
  assert.deepEqual(categories.themes[1].copy['zh-CN'], {
    title: '晴空',
    summary: descriptions['zh-CN'],
  });
  assert.deepEqual(categories.ideas[0].files[2], {
    path: 'ideas/draft/prompts/en.md',
    size: 5,
    sha256: createHash('sha256').update('First').digest('hex'),
  });
  assert.throws(() => checkIndex(root, text), /build:index/);
  put(join(root, 'index.json'), text);
  checkIndex(root, text);
  put(join(draft, 'prompts/en.md'), 'Other');
  const changed = await buildIndex(root);
  assert.throws(() => checkIndex(root, changed.text), /stale/);
});
