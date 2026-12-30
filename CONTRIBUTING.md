# Contributing

[简体中文](#投稿与评审)

Submit a focused pull request with one directory per release under `ideas/`, `plugins/`, `pets/` or `themes/`. Use UTF-8, LF and regular files. Keep drafts, test data, generated archives, credentials and personal data out of the markets. Only include the files described in the market guide.

The directory name must equal the manifest `id` and match `^[a-z][a-z0-9-]{0,63}$`. Plugin and pet IDs share a namespace. List each npm package once. Check for conflicts with the built-ins of the intended distribution. Keep IDs stable across translations and updates.

## Listing fields

Use [listing.json](schemas/listing.schema.json) alongside the market-specific manifest. Each JSON file is limited to 64 KiB. Supply both English and Simplified Chinese display text. The publication rules here are stricter than the Runtime's fallback support.

| Field     | Rule                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `author`  | Required public credit. Omit private contact information.                                                                            |
| `license` | Required distribution terms. Prefer an SPDX expression. Link to any additional terms in the review.                                  |
| `source`  | Public HTTPS origin or source repository. Required for plugins and expected for adapted work. Use a stable link without credentials. |
| `tags`    | Optional list of up to eight unique lowercase slugs, each at most 40 characters.                                                     |
| `version` | Required here only for ideas. Other markets use the version in their manifest.                                                       |

Themes require bilingual `descriptions` in the listing. Other markets use their manifests for display text. Run `pnpm build:index` after changing release files.

## Review and change history

1. Explain what users will see, where the work came from and why redistribution is permitted. Check permissions, external actions and media rights.
2. Run the [checks](README.md#check-content). Include the target host revision, the checks run, any gaps and the outcome in both UI languages. Follow the extra checks for [ideas](ideas/README.md), [plugins](plugins/README.md), [pets](pets/README.md) or [themes](themes/README.md).
3. Use stable `major.minor.patch` versions. Increase the version for changes to templates, behavior or media. Keep only the current release in the tree. Use a separate review to remove a directory, with the reason, affected versions and any migration guidance. Removal does not revoke installed copies or unpublish npm artifacts.

# 投稿与评审

在 `ideas/`、`plugins/`、`pets/` 或 `themes/` 下按条目建目录，提交聚焦的 PR。只放各市场规范列出的普通文件，文本统一 UTF-8 和 LF。草稿、测试数据、生成的压缩包、凭据和个人信息留在市场目录之外。

目录名与清单 `id` 相同，匹配 `^[a-z][a-z0-9-]{0,63}$`。插件和桌宠共用 ID 空间，同一个 npm 包只登记一次。核对目标发行版的内置 ID，翻译和升级时保持 ID 不变。

## 收录字段

每个条目都在专用清单旁放一份 [listing.json](schemas/listing.schema.json)。每份 JSON 文件最多 64 KiB。本仓要求简中和英文展示文案齐全，宿主仍支持旧内容的语言回退。

| 字段      | 约定                                                                              |
| --------- | --------------------------------------------------------------------------------- |
| `author`  | 必填，使用可公开的署名，去掉私人联系方式。                                        |
| `license` | 必填，写明分发授权，优先填写 SPDX 表达式。额外条款在 PR 中给出依据。              |
| `source`  | 公开的 HTTPS 来源或源码链接，插件必填，改编作品注明出处。使用稳定、无凭据的链接。 |
| `tags`    | 可选，最多 8 个不重复的小写英文或数字标签，可用短横线分词，每个最多 40 个字符。   |
| `version` | 仅点子在这里填版本。其他市场从专用清单取版本。                                    |

主题在收录信息中填写双语 `descriptions`，其他市场从专用清单读取文案。修改条目后运行 `pnpm build:index`。

## 变更流程

1. 说明用户能看到什么、内容来源和再分发依据，核对权限、外部操作和素材授权。
2. 按[检查说明](README.zh-CN.md#检查内容)运行校验，附目标宿主提交号、已测项、未测项及中英文界面结果。分别参照[点子](ideas/README.md#点子规范)、[插件](plugins/README.md#插件规范)、[桌宠](pets/README.md#桌宠规范)、[主题](themes/README.md#主题规范)的验收项。
3. 使用稳定的 `主版本.次版本.修订号`。模板、行为或素材更新时递增版本，目录只保留当前版。下架通过独立 PR 删除目录，记录原因、受影响版本和迁移方式。下架不会移除已安装副本，也不会撤回 npm 上的包。
