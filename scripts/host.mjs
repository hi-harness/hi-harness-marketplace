import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Resolve only the public ESM entry of each built workspace package.
function loadPackage(root, name) {
  const dir = join(root, 'packages', name);
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@hi-harness/' + name);
  return import(pathToFileURL(join(dir, pkg.exports['.'].import)).href);
}

export async function loadHost(root) {
  const contracts = await loadPackage(root, 'contracts');
  const sdk = await loadPackage(root, 'plugin-sdk');
  // Inspection never installs. Built-in ID conflicts depend on the target distribution.
  const pets = sdk.createManagedPets({ catalog: () => ({ items: [] }) }, root);
  return {
    idea(item) {
      contracts.ideaDefinitionSchema.parse(item);
    },
    plugin(item) {
      const spec = contracts.pluginPackageSpec(item.packageName + '@' + item.version);
      assert.deepEqual(spec, { name: item.packageName, version: item.version });
      if (item.permissions.length) contracts.pluginPermissionsSchema.parse(item.permissions);
      contracts.pluginDisplayLocalizationSchema.parse(item.localization);
      sdk.checkPluginRuntimeApi(item.runtimeApi);
    },
    async pet(item, archive) {
      contracts.petManifestSchema.parse(item);
      const result = await pets.inspectArchive(
        { scope: { tenantId: 'test', accountId: 'test' } },
        archive,
      );
      assert.equal(result.item.id, item.id);
      assert.equal(result.item.version, item.version);
    },
  };
}
