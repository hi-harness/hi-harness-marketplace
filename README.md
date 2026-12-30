# hi-harness-marketplace

Official marketplace for Hi Harness ideas, plugins, pets and themes.

**English** · [简体中文](README.zh-CN.md) · [Contributing](CONTRIBUTING.md)

This repository holds reviewed content for [Hi Harness](https://github.com/hi-harness/hi-harness). Each directory represents one current release. The desktop and Runtime do not read this repository automatically. Merging a change here does not publish a package, register an idea, or install a pet.

| Market                       | Files under `<id>/`                                          | How the host uses the content                                                                    |
| ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| [Ideas](ideas/README.md)     | `listing.json`, `idea.json` and bilingual prompts for drafts | The Runtime registers a definition and a preparation handler.                                    |
| [Plugins](plugins/README.md) | `listing.json` and `plugin.json`                             | The installer resolves a public npm package at an exact version and requests approval as needed. |
| [Pets](pets/README.md)       | `listing.json`, `pet.json` and `assets/`                     | The desktop inspects and imports a ZIP containing the manifest and its media.                    |
| [Themes](themes/README.md)   | `listing.json`, `theme.json` and optional `assets/`          | Import a palette as JSON or a theme with images as a ZIP.                                        |

`listing.json` carries attribution, licensing and tags. Marketplace metadata stays outside host manifests and pet ZIPs. The [schemas](schemas/) define the submission format. [Review rules](CONTRIBUTING.md) cover versioning, evidence and removal.

## Catalog index

The root [index.json](index.json) has `schemaVersion: 1` and a `categories` object with four arrays sorted by ID. Each release includes bilingual copy, attribution, version and a sorted list of files. Paths start at the repository root. Verify the byte size and SHA-256 of each file from the same commit as the index. The index covers the market directories. Package source and generated archives stay outside them.

Run `pnpm build:index` after editing a release and include the updated index in the same pull request. The generator uses file contents only. It never loads plugin code or contacts npm.

The [Runtime clock source](packages/demo-clock/) is available for review. Its [listing](plugins/demo-clock/plugin.json) describes the planned public release. Verify npm publication before attempting installation.

## Check content

Use Node.js 22.13+ and pnpm 10.32.1. Run from this repository.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm test
```

`pnpm check` validates the four trees and compares the index byte for byte without network access or a host checkout. Tests create disposable inputs outside the catalog. Empty markets are valid.

For compatibility checks, build the public host's `@hi-harness/contracts` and `@hi-harness/plugin-sdk` in a trusted checkout at `../hi-harness`, then run `pnpm check:host`. Set `HI_HARNESS_DIR` to use another checkout. This adds native schema checks, plugin API compatibility, in-memory pet ZIP inspection and theme imports into temporary profiles. It neither fetches nor executes listed npm packages. Record the host commit and actual desktop checks separately in the review.

## Credits

The [weekly report](ideas/weekly-report/) adapts the host definition and its two prompt templates. [Hi, the sprout](pets/demo-pet/) uses the original sprites with a new identity and localized copy. The sleeping sheet was recompressed losslessly. [Sprout sky](themes/demo-theme/) uses the original Hi illustration. See each listing for its source and the [Apache License 2.0](LICENSE-APACHE-2.0) for the applicable terms.
