# hi-harness-marketplace

Official marketplace for Hi Harness ideas, plugins, pets, and more.

**English** · [简体中文](README.zh-CN.md) · [Contributing](CONTRIBUTING.md)

This repository holds reviewed content for [Hi Harness](https://github.com/hi-harness/hi-harness). Each directory represents one current release. The desktop and Runtime do not read this repository automatically. Merging a change here does not publish a package, register an idea, or install a pet.

| Market                       | Files under `<id>/`                                          | How the host uses the content                                                                    |
| ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ |
| [Ideas](ideas/README.md)     | `listing.json`, `idea.json` and bilingual prompts for drafts | The Runtime registers a definition and a preparation handler.                                    |
| [Plugins](plugins/README.md) | `listing.json` and `plugin.json`                             | The installer resolves a public npm package at an exact version and requests approval as needed. |
| [Pets](pets/README.md)       | `listing.json`, `pet.json` and `assets/`                     | The desktop inspects and imports a ZIP containing the manifest and its media.                    |

`listing.json` carries attribution, licensing and tags. Marketplace metadata stays outside host manifests and pet ZIPs. The [schemas](schemas/) define the submission format. [Review rules](CONTRIBUTING.md) cover versioning, evidence and removal.

## Check content

Use Node.js 22.13+ and pnpm 10.32.1. Run from this repository.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm check
pnpm test
```

`pnpm check` validates the three trees without network access or a host checkout. Tests create disposable inputs outside the catalog. Empty markets are valid.

For compatibility checks, build the public host's `@hi-harness/contracts` and `@hi-harness/plugin-sdk` in a trusted checkout at `../hi-harness`, then run `pnpm check:host`. Set `HI_HARNESS_DIR` to use another checkout. This adds native schema checks, plugin API compatibility and in-memory pet ZIP inspection. It neither fetches nor executes listed npm packages. Record the host commit and actual desktop checks separately in the review.
