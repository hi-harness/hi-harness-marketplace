import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { checkMarketplace } from '../scripts/validate.mjs';

function sandbox(t) {
  const root = mkdtempSync(join(tmpdir(), 'marketplace-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of ['ideas', 'plugins', 'pets']) mkdirSync(join(root, name));
  const put = (file, data) =>
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
  function entry(type, manifest, extra = {}) {
    const dir = join(root, type + 's', manifest.id);
    mkdirSync(dir, { recursive: true });
    put(join(dir, 'listing.json'), { author: 'test', license: 'test', ...extra });
    put(join(dir, type + '.json'), manifest);
    return dir;
  }
  return { entry, put, check: (host) => checkMarketplace(root, host) };
}

const labels = { name: 'x', description: 'x' };
const display = {
  ...labels,
  version: '1.0.0',
  localization: { defaultLocale: 'en', translations: { 'zh-CN': labels } },
};

test('an empty market is valid, stray files and misplaced identifiers fail', async (t) => {
  const { check, entry, put } = sandbox(t);
  assert.deepEqual(await check(), { ideas: 0, plugins: 0, pets: 0 });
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
