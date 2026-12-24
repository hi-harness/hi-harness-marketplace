# Plugins

[简体中文](#插件规范) · [Listing rules](../CONTRIBUTING.md) · [Plugin schema](../schemas/plugin.schema.json) · [Host developer guide](https://github.com/hi-harness/hi-harness/blob/main/docs/developers/plugin.md)

Each `plugins/<id>/` contains `listing.json` with a public `source` and `plugin.json` with the reviewed npm release. Keep implementation code, package archives, local trials, organization bundles and account settings outside this directory.

| Field in `plugin.json`                | Source and meaning                                                                                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `kind`                          | Exported manifest ID and `extension` or `channel`. Match `hhPlugin.kind`.                                                                                                       |
| `packageName`, `version`              | Public npm name and exact stable release from `package.json`. Match `manifest.version`. No paths, URLs, aliases, ranges or tags.                                                |
| `name`, `description`, `localization` | Display copy. Use `localization.defaultLocale` for the base text and `localization.translations` for the other language.                                                        |
| `permissions`                         | Effective `hhPlugin.permissions` declaration. Use `[]` if absent for extensions. Channels require `channel:register` and may also request `http:register` and `secrets:manage`. |
| `runtimeApi`                          | Copy the SemVer range from `hhPlugin.runtimeApi` when present. It refers to the host plugin API.                                                                                |

Inspect the published archive against the listing. Run `pnpm hh plugin validate <archive.tgz>` from a built host checkout and test installation in an isolated profile with `hh install <packageName>@<version>`. Review code, dependencies, UI assets and manifest capabilities, including basic permissions omitted from older package metadata. Exercise permission refusal, enable/disable and uninstall. The listing grants no permissions. npm plugins can run Node.js code with Runtime privileges. A pinned initial install may still receive later updates through the host.

## 插件规范

`plugins/<id>/` 仅收录带公开 `source` 的 `listing.json` 和记录审核版本的 `plugin.json`。源码、压缩包、本地试装目录、组织插件包和账号配置留在仓外。

- `id` 取导出清单的 ID，`kind` 与 `hhPlugin.kind` 一致，仅支持 `extension` 和 `channel`。`packageName` 和 `version` 对应公共 npm 包名与稳定精确版本，版本必须与 `manifest.version` 一致。禁止路径、URL、别名、版本范围和标签。
- `name` 和 `description` 使用 `localization.defaultLocale` 的语言，另一种语言填在 `localization.translations`。
- `permissions` 记录 `hhPlugin.permissions` 的实际声明。扩展未声明时填 `[]`。渠道必须含 `channel:register`，可另有 `http:register` 和 `secrets:manage`。包声明了 `hhPlugin.runtimeApi` 时原样填写 `runtimeApi`，它指宿主插件 API 的 SemVer 范围。

取已发布包逐项核对，在已构建的公版仓运行 `pnpm hh plugin validate <archive.tgz>`，用隔离账号验证 `hh install <packageName>@<version>`、拒绝授权、启停和卸载。审查代码、依赖、UI 及清单能力，尤其检查旧包可能省略的基础权限。收录不会自动授权。npm 插件以 Runtime 的系统权限运行 Node.js 代码，首次安装指定版本后仍可通过宿主更新。
